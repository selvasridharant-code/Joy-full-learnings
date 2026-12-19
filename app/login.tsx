import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router } from 'expo-router';
import { BookOpen, LogIn, UserCheck } from 'lucide-react-native';
import { FirebaseMissingBanner } from '../components/FirebaseMissingBanner';
import { EditorialFonts, getPalette } from '../constants/theme';
import {
  setGuestMode,
  signInWithGoogleNative,
  signInWithGoogleWeb,
} from '../services/auth';

export default function LoginScreen() {
  const colorScheme = useColorScheme();
  const palette = getPalette(colorScheme);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setLoading(true);

    try {
      const user =
        Platform.OS === 'web'
          ? await signInWithGoogleWeb()
          : await signInWithGoogleNative();

      if (user) {
        router.replace('/(tabs)');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      if (msg.includes('auth/configuration-not-found')) {
        setErrorMessage(
          'Google Sign-In is not enabled yet in Firebase Console. Open Build → Authentication → Get started → Sign-in method → Google → Enable & Save.'
        );
      } else {
        setErrorMessage(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleContinueAsGuest = async () => {
    setLoading(true);
    try {
      await setGuestMode(true);
      router.replace('/(tabs)');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={styles.inner}>
        <FirebaseMissingBanner />

        <Animated.View
          entering={FadeInDown.duration(450).springify().damping(18)}
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={[styles.logoBadge, { backgroundColor: palette.accentSoft }]}>
            <BookOpen size={28} color={palette.accent} />
          </View>

          <Text
            style={[
              styles.title,
              { color: palette.text, fontFamily: EditorialFonts.serif },
            ]}
          >
            Joyfull Learnings
          </Text>

          <Text style={[styles.subtitle, { color: palette.textMuted }]}>
            One rare English word every morning with its Tamil meaning, pronunciation, and origin.
          </Text>

          {errorMessage && (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
              ]}
            >
              <Text style={[styles.errorText, { color: palette.danger }]}>
                {errorMessage}
              </Text>
            </View>
          )}

          <Pressable
            onPress={handleGoogleSignIn}
            disabled={loading}
            style={({ pressed }) => [
              styles.googleButton,
              {
                backgroundColor: palette.accent,
                opacity: pressed || loading ? 0.82 : 1,
              },
            ]}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <LogIn size={18} color="#FFFFFF" />
            )}
            <Text style={styles.googleButtonText}>
              {loading ? 'Signing in...' : 'Continue with Google'}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleContinueAsGuest}
            disabled={loading}
            style={({ pressed }) => [
              styles.guestButton,
              {
                backgroundColor: palette.surfaceElevated,
                borderColor: palette.border,
                opacity: pressed || loading ? 0.82 : 1,
              },
            ]}
          >
            <UserCheck size={17} color={palette.text} />
            <Text style={[styles.guestButtonText, { color: palette.text }]}>
              Continue as Guest
            </Text>
          </Pressable>

          <Text style={[styles.footnote, { color: palette.textSubtle }]}>
            Sign in with your Google account to sync your learning experience.
          </Text>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  inner: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    gap: 16,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 28,
    gap: 16,
    alignItems: 'center',
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  errorBox: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    fontSize: 13,
    lineHeight: 18,
  },
  googleButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    marginTop: 4,
  },
  googleButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  guestButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 14,
    borderWidth: 1,
  },
  guestButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  footnote: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 4,
  },
});
