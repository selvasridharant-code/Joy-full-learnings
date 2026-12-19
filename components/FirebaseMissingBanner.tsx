import React from 'react';
import { StyleSheet, Text, View, useColorScheme } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { getPalette } from '../constants/theme';
import { getFirebaseConfigStatus } from '../services/firebase';

export function FirebaseMissingBanner() {
  const colorScheme = useColorScheme();
  const palette = getPalette(colorScheme);
  const { isConfigured, missingKeys } = getFirebaseConfigStatus();

  if (isConfigured) {
    return null;
  }

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: palette.warningSoft,
          borderColor: palette.warning,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <AlertTriangle size={18} color={palette.warning} />
        <Text style={[styles.title, { color: palette.warning }]}>
          Firebase Not Configured
        </Text>
      </View>
      <Text style={[styles.body, { color: palette.text }]}>
        Add your Firebase Web App config keys to <Text style={styles.bold}>.env</Text> and restart
        Expo. Missing: {missingKeys.join(', ')}.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
  body: {
    fontSize: 13,
    lineHeight: 19,
  },
  bold: {
    fontWeight: '700',
  },
});
