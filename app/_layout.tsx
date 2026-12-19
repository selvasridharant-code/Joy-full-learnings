import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';
import type { User } from 'firebase/auth';

import { useColorScheme } from '@/components/useColorScheme';
import { getGuestMode, subscribeToAuthChanges } from '../services/auth';
import {
  configureNotificationChannel,
  subscribeToNotificationTaps,
} from '../services/notifications';

export {
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const segments = useSegments();

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  useEffect(() => {
    let active = true;
    const unsubscribeAuth = subscribeToAuthChanges(async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      const guest = nextUser ? false : await getGuestMode();
      if (!active) return;
      setIsGuest(guest);
      setAuthReady(true);
    });
    return () => {
      active = false;
      unsubscribeAuth();
    };
  }, []);

  useEffect(() => {
    if (!loaded || !authReady) return;
    const inLoginScreen = segments[0] === 'login';
    const isAuthenticated = Boolean(user) || isGuest;

    if (!isAuthenticated && !inLoginScreen) {
      router.replace('/login');
    } else if (isAuthenticated && inLoginScreen) {
      router.replace('/(tabs)');
    }
  }, [loaded, authReady, user, isGuest, segments]);

  useEffect(() => {
    configureNotificationChannel().catch(() => {});
    const unsubscribe = subscribeToNotificationTaps((wordId) => {
      if (wordId) {
        router.push({ pathname: '/(tabs)', params: { wordId } });
      } else {
        router.push('/(tabs)');
      }
    });
    return unsubscribe;
  }, []);

  if (!loaded) {
    return null;
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'About Joyfull Learnings' }} />
      </Stack>
    </ThemeProvider>
  );
}
