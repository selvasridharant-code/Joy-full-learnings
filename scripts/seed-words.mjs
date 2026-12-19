import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function loadServiceAccount() {
  const envJson = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (envJson && envJson.trim().length > 0) {
    try {
      return JSON.parse(envJson);
    } catch (error) {
      throw new Error(`Failed to parse FIREBASE_SERVICE_ACCOUNT JSON: ${error.message}`);
    }
  }

  const localKeyPath = path.join(ROOT_DIR, 'serviceAccountKey.json');
  if (fs.existsSync(localKeyPath)) {
    const raw = fs.readFileSync(localKeyPath, 'utf8');
    return JSON.parse(raw);
  }

  throw new Error(
    'Missing Firebase credentials. Set FIREBASE_SERVICE_ACCOUNT env var or place serviceAccountKey.json in the project root.'
  );
}

function toDocId(word) {
  return word
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function seedWords() {
  const serviceAccount = loadServiceAccount();

  if (getApps().length === 0) {
    initializeApp({
      credential: cert(serviceAccount),
    });
  }

  const db = getFirestore();
  const wordsPath = path.join(ROOT_DIR, 'data', 'rare-words.json');
  const rawWords = fs.readFileSync(wordsPath, 'utf8');
  const words = JSON.parse(rawWords);

  if (!Array.isArray(words) || words.length === 0) {
    throw new Error('data/rare-words.json must be a non-empty array.');
  }

  const wordsCol = db.collection('words');
  const existingSnapshot = await wordsCol.select('word').get();
  const existingIds = new Set(existingSnapshot.docs.map((doc) => doc.id));
  const existingWordsLower = new Set(
    existingSnapshot.docs
      .map((doc) => doc.data()?.word)
      .filter((w) => typeof w === 'string')
      .map((w) => w.toLowerCase())
  );

  let added = 0;
  let skipped = 0;
  let batch = db.batch();
  let batchCount = 0;

  for (const entry of words) {
    const docId = toDocId(entry.word);
    if (existingIds.has(docId) || existingWordsLower.has(entry.word.toLowerCase())) {
      skipped += 1;
      continue;
    }

    const docRef = wordsCol.doc(docId);
    batch.set(docRef, {
      word: entry.word,
      phonetic: entry.phonetic,
      partOfSpeech: entry.partOfSpeech,
      meaning: entry.meaning,
      tamilMeaning: entry.tamilMeaning ?? '',
      example: entry.example,
      etymology: entry.etymology,
      isSent: false,
      sentDate: null,
      createdAt: FieldValue.serverTimestamp(),
    });

    existingIds.add(docId);
    existingWordsLower.add(entry.word.toLowerCase());
    added += 1;
    batchCount += 1;

    if (batchCount >= 400) {
      await batch.commit();
      batch = db.batch();
      batchCount = 0;
    }
  }

  if (batchCount > 0) {
    await batch.commit();
  }

  console.log(`Seed complete. Total in JSON: ${words.length} | Added: ${added} | Skipped (already exists): ${skipped}`);
}

seedWords().catch((error) => {
  console.error('Error seeding words:', error.message);
  process.exit(1);
});
