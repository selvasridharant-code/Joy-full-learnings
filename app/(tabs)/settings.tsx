import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { router } from 'expo-router';
import { Bell, CheckCircle2, Database, LogOut, RefreshCw, Share2, User as UserIcon, XCircle } from 'lucide-react-native';
import type { User } from 'firebase/auth';
import { FirebaseMissingBanner } from '../../components/FirebaseMissingBanner';
import { EditorialFonts, getPalette } from '../../constants/theme';
import { signOutUser, subscribeToAuthChanges } from '../../services/auth';
import { getFirebaseConfigStatus } from '../../services/firebase';
import {
  getNotificationPermissionLabel,
  registerForDailyWordNotifications,
  scheduleLocalTestNotification,
  type PermissionLabel,
} from '../../services/notifications';

export default function SettingsScreen() {
  const colorScheme = useColorScheme();
  const palette = getPalette(colorScheme);

  const [permissionStatus, setPermissionStatus] = useState<PermissionLabel>('Undetermined');
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const firebaseStatus = getFirebaseConfigStatus();

  const refreshDiagnostics = useCallback(async () => {
    const label = await getNotificationPermissionLabel();
    setPermissionStatus(label);
  }, []);

  useEffect(() => {
    refreshDiagnostics();
    const unsub = subscribeToAuthChanges(setCurrentUser);
    return unsub;
  }, [refreshDiagnostics]);

  const handleSignOut = async () => {
    await signOutUser();
    router.replace('/login');
  };

  const handleEnableNotifications = async () => {
    setSyncing(true);
    setStatusMessage(null);
    try {
      const result = await registerForDailyWordNotifications();
      setPermissionStatus(result.status);
      if (result.token) {
        setPushToken(result.token);
      }

      if (result.syncedToFirestore) {
        setStatusMessage('Push token registered and synced to Firestore.');
      } else if (result.error) {
        setStatusMessage(result.error);
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleLocalTest = async () => {
    setSendingTest(true);
    try {
      await scheduleLocalTestNotification();
      Alert.alert(
        'Test Scheduled',
        'A local test notification will arrive in 2 seconds.'
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to schedule notification.';
      Alert.alert('Notification Error', message);
    } finally {
      setSendingTest(false);
    }
  };

  const handleShareToken = async () => {
    if (!pushToken) return;
    await Share.share({
      title: 'Joyfull Learnings Expo Push Token',
      message: pushToken,
    });
  };

  const permissionColor =
    permissionStatus === 'Granted'
      ? palette.success
      : permissionStatus === 'Denied'
        ? palette.danger
        : palette.warning;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.content}
    >
      <FirebaseMissingBanner />

      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: palette.text, fontFamily: EditorialFonts.serif }]}>
          Account
        </Text>

        <View style={styles.statusRow}>
          <View style={styles.iconLabel}>
            <UserIcon size={16} color={palette.textMuted} />
            <Text style={[styles.label, { color: palette.textMuted }]}>Signed in as</Text>
          </View>
          <Text style={[styles.value, { color: palette.text }]} numberOfLines={1}>
            {currentUser?.email ?? currentUser?.displayName ?? 'Guest Mode'}
          </Text>
        </View>

        <Pressable
          onPress={handleSignOut}
          style={({ pressed }) => [
            styles.secondaryButton,
            {
              backgroundColor: palette.surfaceElevated,
              borderColor: palette.border,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <LogOut size={17} color={palette.text} />
          <Text style={[styles.secondaryButtonText, { color: palette.text }]}>
            {currentUser ? 'Sign Out' : 'Sign In with Google'}
          </Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: palette.text, fontFamily: EditorialFonts.serif }]}>
          Notifications
        </Text>

        <View style={styles.statusRow}>
          <Text style={[styles.label, { color: palette.textMuted }]}>Permission Status</Text>
          <Text style={[styles.value, { color: permissionColor }]}>{permissionStatus}</Text>
        </View>

        <Pressable
          onPress={handleEnableNotifications}
          disabled={syncing}
          style={({ pressed }) => [
            styles.primaryButton,
            { backgroundColor: palette.accent, opacity: pressed || syncing ? 0.8 : 1 },
          ]}
        >
          {syncing ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <RefreshCw size={17} color="#FFFFFF" />
          )}
          <Text style={styles.primaryButtonText}>
            {syncing ? 'Registering...' : 'Enable / Refresh Notifications'}
          </Text>
        </Pressable>

        <Pressable
          onPress={handleLocalTest}
          disabled={sendingTest}
          style={({ pressed }) => [
            styles.secondaryButton,
            {
              backgroundColor: palette.surfaceElevated,
              borderColor: palette.border,
              opacity: pressed || sendingTest ? 0.8 : 1,
            },
          ]}
        >
          <Bell size={17} color={palette.text} />
          <Text style={[styles.secondaryButtonText, { color: palette.text }]}>
            {sendingTest ? 'Scheduling...' : 'Send Local Test Notification'}
          </Text>
        </Pressable>

        {statusMessage && (
          <Text style={[styles.statusMessage, { color: palette.textMuted }]}>
            {statusMessage}
          </Text>
        )}
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: palette.text, fontFamily: EditorialFonts.serif }]}>
          Diagnostics
        </Text>

        <View style={styles.statusRow}>
          <View style={styles.iconLabel}>
            <Database size={16} color={palette.textMuted} />
            <Text style={[styles.label, { color: palette.textMuted }]}>Firebase Connection</Text>
          </View>
          <View style={styles.iconLabel}>
            {firebaseStatus.isConfigured ? (
              <CheckCircle2 size={16} color={palette.success} />
            ) : (
              <XCircle size={16} color={palette.danger} />
            )}
            <Text
              style={[
                styles.value,
                { color: firebaseStatus.isConfigured ? palette.success : palette.danger },
              ]}
            >
              {firebaseStatus.isConfigured ? 'Connected' : 'Missing .env'}
            </Text>
          </View>
        </View>

        <View style={styles.tokenBlock}>
          <View style={styles.tokenHeader}>
            <Text style={[styles.label, { color: palette.textMuted }]}>Expo Push Token</Text>
            {pushToken && (
              <Pressable onPress={handleShareToken} style={styles.copyButton}>
                <Share2 size={14} color={palette.accent} />
                <Text style={[styles.copyText, { color: palette.accent }]}>Copy / Share</Text>
              </Pressable>
            )}
          </View>
          <View
            style={[
              styles.tokenBox,
              { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
            ]}
          >
            <Text
              selectable
              style={[
                styles.tokenText,
                { color: pushToken ? palette.text : palette.textSubtle, fontFamily: EditorialFonts.mono },
              ]}
            >
              {pushToken ?? 'Tap "Enable / Refresh Notifications" on a physical device to generate a token.'}
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 16,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  iconLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
  },
  value: {
    fontSize: 14,
    fontWeight: '700',
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  statusMessage: {
    fontSize: 13,
    lineHeight: 19,
  },
  tokenBlock: {
    gap: 8,
  },
  tokenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  copyText: {
    fontSize: 13,
    fontWeight: '600',
  },
  tokenBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  tokenText: {
    fontSize: 12,
    lineHeight: 18,
  },
});
