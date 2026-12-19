import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { Bookmark, ChevronDown, ChevronUp, Search, X } from 'lucide-react-native';
import { FirebaseMissingBanner } from '../../components/FirebaseMissingBanner';
import { WordCard } from '../../components/WordCard';
import { EditorialFonts, getPalette } from '../../constants/theme';
import { getFirebaseConfigStatus } from '../../services/firebase';
import {
  fetchSentWordsHistory,
  getBookmarkedWordIds,
  toggleWordBookmark,
} from '../../services/words';
import type { RareWord } from '../../types/word';

export default function VaultScreen() {
  const colorScheme = useColorScheme();
  const palette = getPalette(colorScheme);

  const [words, setWords] = useState<RareWord[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadVault = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const bookmarks = await getBookmarkedWordIds();
      setBookmarkedIds(bookmarks);

      const { isConfigured } = getFirebaseConfigStatus();
      if (!isConfigured) {
        setWords([]);
        return;
      }

      const history = await fetchSentWordsHistory();
      setWords(history);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadVault(false);
  }, [loadVault]);

  useFocusEffect(
    useCallback(() => {
      getBookmarkedWordIds().then(setBookmarkedIds).catch(() => {});
    }, [])
  );

  const handleToggleBookmark = async (wordId: string) => {
    const updated = await toggleWordBookmark(wordId);
    setBookmarkedIds(updated);
  };

  const filteredWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return words.filter((item) => {
      if (bookmarkedOnly && !bookmarkedIds.includes(item.id)) {
        return false;
      }
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q)
      );
    });
  }, [words, searchQuery, bookmarkedOnly, bookmarkedIds]);

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={styles.controls}>
        <FirebaseMissingBanner />

        <View
          style={[
            styles.searchBar,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Search size={18} color={palette.textSubtle} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search word or meaning..."
            placeholderTextColor={palette.textSubtle}
            style={[styles.searchInput, { color: palette.text }]}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
              <X size={17} color={palette.textSubtle} />
            </Pressable>
          )}
        </View>

        <View style={styles.filterRow}>
          <Pressable
            onPress={() => setBookmarkedOnly((prev) => !prev)}
            style={({ pressed }) => [
              styles.filterPill,
              {
                backgroundColor: bookmarkedOnly ? palette.accent : palette.surface,
                borderColor: bookmarkedOnly ? palette.accent : palette.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Bookmark
              size={14}
              color={bookmarkedOnly ? '#FFFFFF' : palette.text}
              fill={bookmarkedOnly ? '#FFFFFF' : 'transparent'}
            />
            <Text
              style={[
                styles.filterPillText,
                { color: bookmarkedOnly ? '#FFFFFF' : palette.text },
              ]}
            >
              Bookmarked Only
            </Text>
          </Pressable>

          <Text style={[styles.countText, { color: palette.textSubtle }]}>
            {filteredWords.length} {filteredWords.length === 1 ? 'word' : 'words'}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={palette.accent} />
        </View>
      ) : (
        <FlatList
          data={filteredWords}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadVault(true)}
              tintColor={palette.accent}
            />
          }
          ListEmptyComponent={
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
                {bookmarkedOnly ? 'No Bookmarked Words' : 'Vault Is Empty'}
              </Text>
              <Text style={[styles.emptyBody, { color: palette.textMuted }]}>
                {bookmarkedOnly
                  ? 'Tap Save on any word to keep it in your personal bookmarks.'
                  : 'Words sent by the daily push notification will appear here in chronological order.'}
              </Text>
            </View>
          }
          renderItem={({ item, index }) => {
            const isExpanded = expandedId === item.id;
            const isBookmarked = bookmarkedIds.includes(item.id);

            if (isExpanded) {
              return (
                <Animated.View
                  layout={LinearTransition.springify().damping(18)}
                  style={styles.expandedWrapper}
                >
                  <Pressable
                    onPress={() => setExpandedId(null)}
                    style={[
                      styles.collapseHeader,
                      { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
                    ]}
                  >
                    <Text style={[styles.collapseText, { color: palette.textMuted }]}>
                      Collapse {item.word}
                    </Text>
                    <ChevronUp size={18} color={palette.textMuted} />
                  </Pressable>
                  <WordCard
                    key={item.id}
                    word={item}
                    isBookmarked={isBookmarked}
                    onToggleBookmark={handleToggleBookmark}
                    compactHeader
                  />
                </Animated.View>
              );
            }

            return (
              <Animated.View
                entering={FadeInDown.delay(Math.min(index, 8) * 35).duration(300)}
                layout={LinearTransition.springify().damping(18)}
              >
                <Pressable
                  onPress={() => setExpandedId(item.id)}
                  style={({ pressed }) => [
                    styles.rowCard,
                    {
                      backgroundColor: palette.surface,
                      borderColor: palette.border,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <View style={styles.rowMain}>
                    <View style={styles.rowHeader}>
                      <Text
                        style={[
                          styles.rowWord,
                          { color: palette.text, fontFamily: EditorialFonts.serif },
                        ]}
                      >
                        {item.word}
                      </Text>
                      <View style={styles.rowMeta}>
                        {isBookmarked && (
                          <Bookmark size={14} color={palette.accent} fill={palette.accent} />
                        )}
                        {item.sentDate && (
                          <Text style={[styles.rowDate, { color: palette.textSubtle }]}>
                            {item.sentDate}
                          </Text>
                        )}
                        <ChevronDown size={18} color={palette.textSubtle} />
                      </View>
                    </View>
                    <Text style={[styles.rowMeaning, { color: palette.textMuted }]} numberOfLines={2}>
                      {item.meaning}
                    </Text>
                  </View>
                </Pressable>
              </Animated.View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  controls: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 12,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    padding: 0,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  countText: {
    fontSize: 13,
    fontWeight: '500',
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 20,
    paddingTop: 8,
    gap: 12,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  rowCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  rowMain: {
    gap: 6,
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  rowWord: {
    fontSize: 20,
    fontWeight: '700',
  },
  rowMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowDate: {
    fontSize: 12,
  },
  rowMeaning: {
    fontSize: 14,
    lineHeight: 20,
  },
  expandedWrapper: {
    gap: 8,
  },
  collapseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  collapseText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  emptyBody: {
    fontSize: 14,
    lineHeight: 21,
  },
});
