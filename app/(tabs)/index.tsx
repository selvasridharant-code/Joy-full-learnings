import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { FirebaseMissingBanner } from '../../components/FirebaseMissingBanner';
import { WordCard } from '../../components/WordCard';
import { EditorialFonts, getPalette } from '../../constants/theme';
import { getFirebaseConfigStatus } from '../../services/firebase';
import {
  fetchLatestSentWord,
  fetchWordById,
  getBookmarkedWordIds,
  getSampleWord,
  toggleWordBookmark,
} from '../../services/words';
import type { RareWord } from '../../types/word';

export default function TodayScreen() {
  const colorScheme = useColorScheme();
  const palette = getPalette(colorScheme);
  const { wordId } = useLocalSearchParams<{ wordId?: string }>();

  const [word, setWord] = useState<RareWord | null>(null);
  const [sampleIndex, setSampleIndex] = useState<number | null>(null);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);

      try {
        const bookmarks = await getBookmarkedWordIds();
        setBookmarkedIds(bookmarks);

        const { isConfigured } = getFirebaseConfigStatus();
        if (!isConfigured) {
          setWord(null);
          return;
        }

        const fetched =
          typeof wordId === 'string' && wordId.length > 0
            ? (await fetchWordById(wordId)) ?? (await fetchLatestSentWord())
            : await fetchLatestSentWord();

        setWord(fetched);
        if (fetched) {
          setSampleIndex(null);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load today’s word.';
        setErrorMessage(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [wordId]
  );

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      getBookmarkedWordIds().then(setBookmarkedIds).catch(() => {});
    }, [])
  );

  const handleToggleBookmark = async (id: string) => {
    const updated = await toggleWordBookmark(id);
    setBookmarkedIds(updated);
  };

  const handlePreviewSample = () => {
    setSampleIndex((prev) => (prev === null ? 0 : prev + 1));
  };

  const displayedWord = word ?? (sampleIndex !== null ? getSampleWord(sampleIndex) : null);
  const isSample = word === null && sampleIndex !== null;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          tintColor={palette.accent}
        />
      }
    >
      <FirebaseMissingBanner />

      <View style={styles.headerBlock}>
        <Text style={[styles.kicker, { color: palette.accent }]}>DAILY LEXICON</Text>
        <Text style={[styles.subtitle, { color: palette.textMuted }]}>
          One uncommon English word every morning at 8:00 AM IST.
        </Text>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={palette.accent} />
          <Text style={[styles.loadingText, { color: palette.textMuted }]}>
            Fetching today’s rare word...
          </Text>
        </View>
      ) : errorMessage ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: palette.surface, borderColor: palette.danger },
          ]}
        >
          <Text style={[styles.emptyTitle, { color: palette.danger }]}>Could Not Load Word</Text>
          <Text style={[styles.emptyBody, { color: palette.textMuted }]}>{errorMessage}</Text>
          <Pressable
            onPress={() => loadData(false)}
            style={[styles.primaryButton, { backgroundColor: palette.accent }]}
          >
            <Text style={styles.primaryButtonText}>Try Again</Text>
          </Pressable>
        </View>
      ) : displayedWord ? (
        <View style={styles.wordWrapper}>
          <WordCard
            key={displayedWord.id}
            word={displayedWord}
            isBookmarked={bookmarkedIds.includes(displayedWord.id)}
            onToggleBookmark={handleToggleBookmark}
            isSamplePreview={isSample}
          />
          {isSample && (
            <Pressable
              onPress={handlePreviewSample}
              style={({ pressed }) => [
                styles.secondaryButton,
                {
                  borderColor: palette.border,
                  backgroundColor: palette.surface,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Sparkles size={16} color={palette.accent} />
              <Text style={[styles.secondaryButtonText, { color: palette.text }]}>
                Preview Another Sample Word
              </Text>
            </Pressable>
          )}
        </View>
      ) : (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text
            style={[
              styles.emptyTitle,
              { color: palette.text, fontFamily: EditorialFonts.serif },
            ]}
          >
            No Word Dispatched Yet
          </Text>
          <Text style={[styles.emptyBody, { color: palette.textMuted }]}>
            Your first rare word will arrive at 8:00 AM IST, or whenever you trigger the daily push
            workflow. Until then, explore a sample word from the collection.
          </Text>
          <Pressable
            onPress={handlePreviewSample}
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: palette.accent, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Sparkles size={17} color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>Preview Sample Word</Text>
          </Pressable>
        </View>
      )}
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
    gap: 18,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  headerBlock: {
    gap: 4,
  },
  kicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  centerBox: {
    paddingVertical: 64,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
  },
  wordWrapper: {
    gap: 14,
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    gap: 12,
    alignItems: 'flex-start',
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
  },
  emptyBody: {
    fontSize: 15,
    lineHeight: 22,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 4,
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
