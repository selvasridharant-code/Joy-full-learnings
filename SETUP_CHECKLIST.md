# LexiRare Setup Checklist (₹0 / Zero-Cost Stack)

Follow these steps once to connect Firebase, seed your 100 rare words, enable daily 8:00 AM IST push notifications, and build your installable Android APK.

---

## 1. Create a Free Firebase Project (Spark Plan)
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a new project (stay on the **Spark Plan — ₹0**; do not enable billing).
2. In **Build → Firestore Database**, click **Create database** and choose **Production mode** in your preferred region.

---

## 2. Publish `firestore.rules`
1. Open **Firestore Database → Rules** in the Firebase Console.
2. Copy the contents of [`firestore.rules`](./firestore.rules) and paste them into the editor.
3. Click **Publish**.

---

## 3. Add Firebase Web App Config to `.env`
1. In Firebase Console, go to **Project Settings (gear icon) → General → Your apps → Add app (`</>` Web)**.
2. Register the app (no Hosting needed) and copy the `firebaseConfig` values.
3. Paste all 6 values into your local [`.env`](./.env) file:
   - `EXPO_PUBLIC_FIREBASE_API_KEY`
   - `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
   - `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `EXPO_PUBLIC_FIREBASE_APP_ID`

---

## 4. Seed the 100 Rare Words
1. In Firebase Console, go to **Project Settings → Service accounts → Generate new private key**.
2. Save the downloaded JSON file as `serviceAccountKey.json` in the project root (it is gitignored).
3. Run the idempotent seeder:
   ```bash
   node scripts/seed-words.mjs
   ```
   You should see `Added: 100 | Skipped: 0`.

---

## 5. Enable Daily 8:00 AM IST Push Notifications (GitHub Actions)
1. Push this repository to GitHub (verify `.env` and `serviceAccountKey.json` are **not** committed).
2. In your GitHub repo, go to **Settings → Secrets and variables → Actions → New repository secret**.
3. Create a secret named **`FIREBASE_SERVICE_ACCOUNT`** and paste the entire contents of `serviceAccountKey.json`.
4. Go to **Actions → Daily Rare Word Push → Run workflow** to test a live push immediately.
   - The cron schedule `30 2 * * *` runs automatically every day at **8:00 AM IST**.

---

## 6. Build the Free Installable Android APK (EAS Build)
1. Install/login to EAS CLI:
   ```bash
   npx eas-cli@latest login
   ```
2. Initialize the EAS project (creates `extra.eas.projectId` in `app.json` for Expo Push Tokens):
   ```bash
   npx eas-cli@latest init
   ```
3. Build the installable APK using the `preview` profile in `eas.json`:
   ```bash
   npx eas-cli@latest build -p android --profile preview
   ```
4. Download and install the APK on your Android phone, open **Settings**, and tap **Enable / Refresh Notifications** to register your device token in Firestore.
