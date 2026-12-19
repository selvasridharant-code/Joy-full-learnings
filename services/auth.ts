import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import { getFirebaseApp } from './firebase';

const GUEST_MODE_KEY = '@lexirare/guest_mode_v1';

let authInstance: Auth | null = null;
let nativeGoogleConfigured = false;

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!authInstance) {
    authInstance = getAuth(app);
  }
  return authInstance;
}

export function getGoogleOAuthConfig() {
  return {
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || undefined,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.trim() || undefined,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || undefined,
  };
}

export function subscribeToAuthChanges(callback: (user: User | null) => void): () => void {
  const auth = getFirebaseAuth();
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogleWeb(): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase is not configured. Check your .env file.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  await setGuestMode(false);
  return result.user;
}

export async function signInWithGoogleNative(): Promise<User | null> {
  if (Platform.OS === 'web') {
    return signInWithGoogleWeb();
  }

  const { webClientId } = getGoogleOAuthConfig();
  if (!webClientId) {
    throw new Error(
      'Missing EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in .env for native Google Sign-In.'
    );
  }

  // Lazy-require native module so web bundle never breaks
  const {
    GoogleSignin,
    isCancelledResponse,
    isSuccessResponse,
  } = require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');

  if (!nativeGoogleConfigured) {
    GoogleSignin.configure({
      webClientId,
      offlineAccess: false,
    });
    nativeGoogleConfigured = true;
  }

  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();

  if (isCancelledResponse(response)) {
    return null;
  }

  if (!isSuccessResponse(response) || !response.data.idToken) {
    throw new Error('Google Sign-In did not return an ID token.');
  }

  return signInWithGoogleIdToken(response.data.idToken);
}

export async function signInWithGoogleIdToken(idToken: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase is not configured. Check your .env file.');
  }
  const credential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(auth, credential);
  await setGuestMode(false);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await setGuestMode(false);
  if (Platform.OS !== 'web') {
    try {
      const { GoogleSignin } = require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');
      await GoogleSignin.signOut();
    } catch {
      // Ignore if not signed in natively
    }
  }
  const auth = getFirebaseAuth();
  if (auth && auth.currentUser) {
    await signOut(auth);
  }
}

export async function getGuestMode(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(GUEST_MODE_KEY)) === 'true';
  } catch {
    return false;
  }
}

export async function setGuestMode(enabled: boolean): Promise<void> {
  if (enabled) {
    await AsyncStorage.setItem(GUEST_MODE_KEY, 'true');
  } else {
    await AsyncStorage.removeItem(GUEST_MODE_KEY);
  }
}
