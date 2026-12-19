import * as Speech from 'expo-speech';
import { Bookmark, Share2, Volume2 } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { EditorialFonts, getPalette } from '../constants/theme';
import type { RareWord } from '../types/word';

interface WordCardProps {
  word: RareWord;
  isBookmarked: boolean;
  onToggleBookmark: (wordId: string) => void;
  isSamplePreview?: boolean;
  compactHeader?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function ActionPill({
  onPress,
  backgroundColor,
  borderColor,
  accessibilityLabel,
  children,
}: {
  onPress: () => void;
  backgroundColor: string;
  borderColor: string;
  accessibilityLabel: string;
  children: React.ReactNode;
}) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.94, { damping: 15, stiffness: 300 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 12, stiffness: 260 });
      }}
      style={[
        styles.actionButton,
        { backgroundColor, borderColor },
        animatedStyle,
      ]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      {children}
    </AnimatedPressable>
  );
}

export function WordCard({
  word,
  isBookmarked,
  onToggleBookmark,
  isSamplePreview = false,
  compactHeader = false,
}: WordCardProps) {
  const colorScheme = useColorScheme();
  const palette = getPalette(colorScheme);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const handleListen = () => {
    Speech.stop();
    setIsSpeaking(true);
    Speech.speak(word.word, {
      language: 'en-US',
      rate: 0.9,
      onDone: () => setIsSpeaking(false),
      onStopped: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const handleShare = async () => {
    const message = [
      `✨ Rare Word: ${word.word} (${word.phonetic}) [${word.partOfSpeech}]`,
      '',
      `Meaning: ${word.meaning}`,
      ...(word.tamilMeaning ? [`தமிழ்: ${word.tamilMeaning}`] : []),
      `Example: "${word.example}"`,
      '',
      `Origin: ${word.etymology}`,
      '',
      '— Learned on Joyfull Learnings',
    ].join('\n');

    await Share.share({
      title: `Joyfull Learnings: ${word.word}`,
      message,
    });
  };

  return (
    <Animated.View
      entering={FadeInDown.duration(400).springify().damping(18)}
      style={[
        styles.card,
        {
          backgroundColor: palette.surface,
          borderColor: palette.border,
          shadowColor: '#000000',
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.badgeRow}>
          <View style={[styles.posBadge, { backgroundColor: palette.accentSoft }]}>
            <Text style={[styles.posText, { color: palette.accent }]}>
              {word.partOfSpeech.toUpperCase()}
            </Text>
          </View>
          {isSamplePreview && (
            <View style={[styles.sampleBadge, { backgroundColor: palette.warningSoft }]}>
              <Text style={[styles.sampleText, { color: palette.warning }]}>SAMPLE PREVIEW</Text>
            </View>
          )}
        </View>
        {word.sentDate && (
          <Text style={[styles.dateText, { color: palette.textSubtle }]}>{word.sentDate}</Text>
        )}
      </View>

      <Text
        style={[
          compactHeader ? styles.wordTitleCompact : styles.wordTitle,
          { color: palette.text, fontFamily: EditorialFonts.serif },
        ]}
      >
        {word.word}
      </Text>

      <Text style={[styles.phonetic, { color: palette.textMuted, fontFamily: EditorialFonts.mono }]}>
        {word.phonetic}
      </Text>

      <View style={styles.actionRow}>
        <ActionPill
          onPress={handleListen}
          backgroundColor={isSpeaking ? palette.accent : palette.surfaceElevated}
          borderColor={isSpeaking ? palette.accent : palette.border}
          accessibilityLabel={`Pronounce ${word.word}`}
        >
          <Volume2 size={17} color={isSpeaking ? '#FFFFFF' : palette.text} />
          <Text style={[styles.actionLabel, { color: isSpeaking ? '#FFFFFF' : palette.text }]}>
            {isSpeaking ? 'Speaking...' : 'Listen'}
          </Text>
        </ActionPill>

        <ActionPill
          onPress={() => onToggleBookmark(word.id)}
          backgroundColor={isBookmarked ? palette.accentSoft : palette.surfaceElevated}
          borderColor={isBookmarked ? palette.accent : palette.border}
          accessibilityLabel={isBookmarked ? 'Remove bookmark' : 'Bookmark word'}
        >
          <Bookmark
            size={17}
            color={isBookmarked ? palette.accent : palette.text}
            fill={isBookmarked ? palette.accent : 'transparent'}
          />
          <Text style={[styles.actionLabel, { color: isBookmarked ? palette.accent : palette.text }]}>
            {isBookmarked ? 'Saved' : 'Save'}
          </Text>
        </ActionPill>

        <ActionPill
          onPress={handleShare}
          backgroundColor={palette.surfaceElevated}
          borderColor={palette.border}
          accessibilityLabel={`Share ${word.word}`}
        >
          <Share2 size={17} color={palette.text} />
          <Text style={[styles.actionLabel, { color: palette.text }]}>Share</Text>
        </ActionPill>
      </View>

      <View style={[styles.divider, { backgroundColor: palette.border }]} />

      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: palette.textSubtle }]}>DEFINITION</Text>
        <Text style={[styles.meaningText, { color: palette.text }]}>{word.meaning}</Text>
      </View>

      {Boolean(word.tamilMeaning) && (
        <View
          style={[
            styles.tamilBox,
            { backgroundColor: palette.accentSoft, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.sectionLabel, { color: palette.accent }]}>
            தமிழ் பொருள் (TAMIL)
          </Text>
          <Text style={[styles.tamilMeaningText, { color: palette.text }]}>
            {word.tamilMeaning}
          </Text>
        </View>
      )}

      <View
        style={[
          styles.exampleBox,
          { backgroundColor: palette.surfaceElevated, borderLeftColor: palette.accent },
        ]}
      >
        <Text style={[styles.sectionLabel, { color: palette.textSubtle }]}>IN CONTEXT</Text>
        <Text style={[styles.exampleText, { color: palette.text, fontFamily: EditorialFonts.serif }]}>
          “{word.example}”
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: palette.textSubtle }]}>ETYMOLOGY & ORIGIN</Text>
        <Text style={[styles.etymologyText, { color: palette.textMuted }]}>{word.etymology}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 24,
    gap: 15,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  posBadge: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
  },
  posText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  sampleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  sampleText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '500',
  },
  wordTitle: {
    fontSize: 40,
    fontWeight: '700',
    letterSpacing: -0.6,
    marginTop: 2,
  },
  wordTitleCompact: {
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginTop: 2,
  },
  phonetic: {
    fontSize: 16,
    marginTop: -6,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  section: {
    gap: 6,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  meaningText: {
    fontSize: 17,
    lineHeight: 26,
    fontWeight: '500',
  },
  tamilBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  tamilMeaningText: {
    fontSize: 16,
    lineHeight: 25,
    fontWeight: '600',
  },
  exampleBox: {
    borderLeftWidth: 3,
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  exampleText: {
    fontSize: 16,
    lineHeight: 24,
    fontStyle: 'italic',
  },
  etymologyText: {
    fontSize: 14,
    lineHeight: 21,
  },
});
