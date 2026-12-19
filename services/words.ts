import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import rareWordsData from '../data/rare-words.json';
import type { RareWord, RareWordSeed } from '../types/word';
import { getFirebaseDb } from './firebase';

const BOOKMARKS_STORAGE_KEY = '@lexirare/bookmarks_v1';

export function getSampleWord(index = 0): RareWord {
  const seeds = rareWordsData as RareWordSeed[];
  const safeIndex = Math.abs(index) % seeds.length;
  const item = seeds[safeIndex];
  return {
    id: item.word.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    ...item,
    isSent: false,
    sentDate: null,
  };
}

function mapDocToRareWord(id: string, data: Record<string, unknown>): RareWord {
  return {
    id,
    word: String(data.word ?? ''),
    phonetic: String(data.phonetic ?? ''),
    partOfSpeech: String(data.partOfSpeech ?? ''),
    meaning: String(data.meaning ?? ''),
    tamilMeaning: String(data.tamilMeaning ?? ''),
    example: String(data.example ?? ''),
    etymology: String(data.etymology ?? ''),
    isSent: Boolean(data.isSent),
    sentDate: typeof data.sentDate === 'string' ? data.sentDate : null,
  };
}

export async function fetchLatestSentWord(): Promise<RareWord | null> {
  const history = await fetchSentWordsHistory();
  return history[0] ?? null;
}

export async function fetchWordById(wordId: string): Promise<RareWord | null> {
  const db = getFirebaseDb();
  if (!db) return null;

  const snap = await getDoc(doc(db, 'words', wordId));
  if (!snap.exists()) return null;

  return mapDocToRareWord(snap.id, snap.data() as Record<string, unknown>);
}

export async function fetchSentWordsHistory(): Promise<RareWord[]> {
  const db = getFirebaseDb();
  if (!db) return [];

  const q = query(
    collection(db, 'words'),
    where('isSent', '==', true)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs
    .map((d) => mapDocToRareWord(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => (b.sentDate ?? '').localeCompare(a.sentDate ?? ''));
}

export async function getBookmarkedWordIds(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export async function toggleWordBookmark(wordId: string): Promise<string[]> {
  const current = await getBookmarkedWordIds();
  const exists = current.includes(wordId);
  const updated = exists ? current.filter((id) => id !== wordId) : [wordId, ...current];
  await AsyncStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}
