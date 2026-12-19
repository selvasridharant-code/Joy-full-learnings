import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const EXPO_PUSH_ENDPOINT = 'https://exp.host/--/api/v2/push/send';
const BATCH_SIZE = 100;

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

function getTodayDateStringIST() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function isExpoPushToken(token) {
  return (
    typeof token === 'string' &&
    (token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken['))
  );
}

async function sendExpoPushBatch(messages) {
  const response = await fetch(EXPO_PUSH_ENDPOINT, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Accept-encoding': 'gzip, deflate',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(messages),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Expo Push API returned HTTP ${response.status}: ${text}`);
  }

  return response.json();
}

async function runDailyPush() {
  const serviceAccount = loadServiceAccount();

  if (getApps().length === 0) {
    initializeApp({
      credential: cert(serviceAccount),
    });
  }

  const db = getFirestore();

  // 1. Query unsent words
  const unsentSnapshot = await db.collection('words').where('isSent', '==', false).get();

  if (unsentSnapshot.empty) {
    console.log('No unsent words remaining in Firestore. Exiting cleanly.');
    return;
  }

  // Pick 1 random unsent word
  const randomIndex = Math.floor(Math.random() * unsentSnapshot.docs.length);
  const pickedDoc = unsentSnapshot.docs[randomIndex];
  const wordData = pickedDoc.data();
  const sentDate = getTodayDateStringIST();

  console.log(`Selected word: "${wordData.word}" (id: ${pickedDoc.id}) for ${sentDate}`);

  // 2. Fetch all device tokens
  const devicesSnapshot = await db.collection('devices').get();
  const tokens = Array.from(
    new Set(
      devicesSnapshot.docs
        .map((doc) => doc.data()?.token ?? doc.id)
        .filter((token) => isExpoPushToken(token))
    )
  );

  if (tokens.length === 0) {
    console.log('No registered Expo push tokens found in Firestore "devices" collection. Exiting cleanly.');
    return;
  }

  console.log(`Found ${tokens.length} unique registered device token(s). Sending notifications...`);

  // 3. Send push notifications in batches of 100
  const messages = tokens.map((token) => ({
    to: token,
    sound: 'default',
    title: `Today's Rare Word: ${wordData.word}`,
    body: wordData.meaning,
    data: {
      wordId: pickedDoc.id,
      word: wordData.word,
    },
    channelId: 'daily-word',
  }));

  let successCount = 0;
  let errorCount = 0;

  for (let i = 0; i < messages.length; i += BATCH_SIZE) {
    const chunk = messages.slice(i, i + BATCH_SIZE);
    const result = await sendExpoPushBatch(chunk);
    const tickets = Array.isArray(result?.data) ? result.data : [];

    for (const ticket of tickets) {
      if (ticket?.status === 'ok') {
        successCount += 1;
      } else {
        errorCount += 1;
        console.warn('Push ticket error:', JSON.stringify(ticket));
      }
    }
  }

  // 4. Mark word as sent so it is never picked again
  await pickedDoc.ref.update({
    isSent: true,
    sentDate,
    sentAt: FieldValue.serverTimestamp(),
  });

  console.log(
    `Done. Word "${wordData.word}" marked isSent=true (sentDate=${sentDate}). Push tickets ok=${successCount}, error=${errorCount}.`
  );
}

runDailyPush().catch((error) => {
  console.error('Daily push failed:', error.message);
  process.exit(1);
});
