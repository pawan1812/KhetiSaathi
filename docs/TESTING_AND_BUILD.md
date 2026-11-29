# KhetiSaathi Android — Testing, Build & Google Play Deployment Guide

## 1. Environment Configuration (`Android App/.env`)
Copy `.env.example` to `.env`:
```bash
cd "Android App"
cp .env.example .env
```
Configure `EXPO_PUBLIC_API_URL` to point to your deployed Next.js backend (default: `https://khethisaathi.vercel.app`) and optional public `EXPO_PUBLIC_FIREBASE_*` identifiers.
> **Security Rule**: Never place `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, or Firebase Admin SDK private keys in `.env` inside `Android App/`.

---

## 2. Running Automated Quality Checks

```bash
cd "Android App"

# 1. Strict TypeScript Check
npm run typecheck

# 2. Automated Unit & Domain Safety Tests (Jest)
npm test

# 3. Expo Health & SDK Compatibility Diagnostics
npx expo-doctor
```

---

## 3. Generating Android Builds (Zero-Cost Local Gradle + Optional EAS)

### Option A — Unlimited Zero-Cost Local Android Build (Recommended)
Prerequisites: JDK 17+ and Android SDK (both already verified on this workstation).

1. **Generate Signed Upload Keystore (First time only — keep secret & never commit to git!)**:
   ```bash
   keytool -genkeypair -v -storetype PKCS12 -keystore android/app/khetisaathi-release.keystore -alias khetisaathi-key -keyalg RSA -keysize 2048 -validity 10000
   ```
   Configure `MYAPP_UPLOAD_STORE_FILE`, `MYAPP_UPLOAD_KEY_ALIAS`, `MYAPP_UPLOAD_STORE_PASSWORD`, and `MYAPP_UPLOAD_KEY_PASSWORD` in `android/gradle.properties` (excluded from git).

2. **Build Development / Testing APK**:
   ```bash
   cd "Android App/android"
   ./gradlew assembleDebug
   # Output: android/app/build/outputs/apk/debug/app-debug.apk
   ```

3. **Build Production Release APK**:
   ```bash
   cd "Android App/android"
   ./gradlew assembleRelease
   # Output: android/app/build/outputs/apk/release/app-release.apk
   ```

4. **Build Production Android App Bundle (.aab) for Google Play Store**:
   ```bash
   cd "Android App/android"
   ./gradlew bundleRelease
   # Output: android/app/build/outputs/bundle/release/app-release.aab
   ```

> **Note on Existing Native Project**: If `app.json` plugins or permissions change, run `npx expo prebuild --platform android --clean` before running Gradle release tasks so native manifests match `app.json`.

### Option B — Expo Application Services (EAS Build)
`Android App/eas.json` is configured with `development`, `preview` (APK), and `production` (AAB) profiles:
```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview      # Generates APK
eas build -p android --profile production   # Generates Play Store AAB
```
*(Note: EAS free plan has monthly hosted build quotas and queue wait times; Option A local Gradle builds have zero cost and no limits.)*

---

## 4. Google Play Store Publishing Checklist
1. Verify all items in `docs/ASSET_LICENSES.md` (`khetisaathi_hero.jpg`, `leaf_sample.jpg`, launcher icon provenance) are cleared or replaced with verified owner/open-license assets.
2. Increment `expo.version` in `app.json` and `versionCode` / `versionName` in `android/app/build.gradle`.
3. Sign `.aab` using your private upload keystore (enable Play App Signing in Google Play Console).
4. Complete Data Safety form in Play Console:
   - Coarse/Fine Location (used solely for local weather & APMC mandi distance).
   - Camera / Photos (used solely for user-initiated leaf disease diagnosis).
   - Account info (username, phone, crops stored in Firebase/Next.js backend).
5. Upload `app-release.aab` to Internal Testing track first and verify on physical Android devices (API 24+ low-end & mid-range devices).
