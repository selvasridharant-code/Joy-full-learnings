import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Platform } from 'react-native';
import { getFirebaseDb } from './firebase';

export const DAILY_WORD_CHANNEL_ID = 'daily-word';

export type PermissionLabel = 'Granted' | 'Denied' | 'Undetermined' | 'Physical Device Required';

export interface NotificationRegistrationResult {
  status: PermissionLabel;
  token: string | null;
  syncedToFirestore: boolean;
  error?: string;
}

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function configureNotificationChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(DAILY_WORD_CHANNEL_ID, {
      name: 'Daily Rare Word',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#7C3AED',
      sound: 'default',
    });
  }
}

export async function getNotificationPermissionLabel(): Promise<PermissionLabel> {
  if (!Device.isDevice) {
    return 'Physical Device Required';
  }
  const { status } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return 'Granted';
  if (status === 'denied') return 'Denied';
  return 'Undetermined';
}

function resolveEasProjectId(): string | undefined {
  const fromExpoConfig = Constants.expoConfig?.extra?.eas?.projectId;
  if (typeof fromExpoConfig === 'string' && fromExpoConfig.length > 0) {
    return fromExpoConfig;
  }
  const fromEasConfig = Constants.easConfig?.projectId;
  if (typeof fromEasConfig === 'string' && fromEasConfig.length > 0) {
    return fromEasConfig;
  }
  return undefined;
}

function sanitizeTokenForDocId(token: string): string {
  return token.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export async function registerForDailyWordNotifications(): Promise<NotificationRegistrationResult> {
  await configureNotificationChannel();

  if (!Device.isDevice) {
    return {
      status: 'Physical Device Required',
      token: null,
      syncedToFirestore: false,
      error: 'Push notifications require a physical iOS or Android device.',
    };
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return {
      status: 'Denied',
      token: null,
      syncedToFirestore: false,
      error: 'Notification permission was denied.',
    };
  }

  try {
    const projectId = resolveEasProjectId();
    const tokenResponse = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    const token = tokenResponse.data;

    const db = getFirebaseDb();
    if (!db) {
      return {
        status: 'Granted',
        token,
        syncedToFirestore: false,
        error: 'Firebase is not configured (.env missing). Token was not saved to Firestore.',
      };
    }

    // Deduplicated upsert keyed by sanitized token
    const deviceDocId = sanitizeTokenForDocId(token);
    await setDoc(
      doc(db, 'devices', deviceDocId),
      {
        token,
        platform: Platform.OS,
        deviceName: Device.modelName ?? 'Unknown Device',
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    return {
      status: 'Granted',
      token,
      syncedToFirestore: true,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown registration error';
    return {
      status: 'Granted',
      token: null,
      syncedToFirestore: false,
      error: message,
    };
  }
}

export async function scheduleLocalTestNotification(): Promise<void> {
  await configureNotificationChannel();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Today's Rare Word: Apricity",
      body: 'The warmth of the sun in winter.',
      sound: 'default',
      data: { wordId: 'apricity', isTest: true },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
      channelId: DAILY_WORD_CHANNEL_ID,
    },
  });
}

export function subscribeToNotificationTaps(
  onTap: (wordId?: string) => void
): () => void {
  if (Platform.OS === 'web') {
    return () => {};
  }

  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data as
      | { wordId?: unknown }
      | undefined;
    const wordId = typeof data?.wordId === 'string' ? data.wordId : undefined;
    onTap(wordId);
  });

  return () => {
    subscription.remove();
  };
}
