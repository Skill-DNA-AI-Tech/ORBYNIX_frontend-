# ORBYNIX Android (React Native + Expo Prebuild)

Real native Android app mirroring the ORBYNIX website (`ORBYNIX_frontend-`) design system, branding, user flows, and FastAPI backend (`ORBYNIX_backend-`). **No WebView. No Google Play / Firebase / FCM dependencies. No `REQUEST_INSTALL_PACKAGES`.**

## Setup

```bash
cd mobile
npm install
cp .env.example .env
# Edit .env with EXPO_PUBLIC_API_BASE_URL and EXPO_PUBLIC_SITE_URL
```

Run locally in Expo / dev client:

```bash
npx expo start
```

Or compile & run on a connected Android device / emulator:

```bash
npx expo run:android
```

## Prebuild & Local Signed Release APK (Windows PowerShell)

1. **Generate the native Android project**

   ```powershell
   npx expo prebuild --platform android
   ```

2. **Generate a local release keystore (store OUTSIDE Git!)**

   ```powershell
   New-Item -ItemType Directory -Force "$HOME\.orbynix-keys" | Out-Null
   keytool -genkeypair -v -storetype PKCS12 `
     -keystore "$HOME\.orbynix-keys\orbynix-release.keystore" `
     -alias orbynix-release `
     -keyalg RSA -keysize 2048 -validity 10000
   ```

   Store the credentials in your user Gradle properties (`$HOME\.gradle\gradle.properties`), **never** in this repo:

   ```properties
   ORBYNIX_UPLOAD_STORE_FILE=C:/Users/<YOU>/.orbynix-keys/orbynix-release.keystore
   ORBYNIX_UPLOAD_STORE_PASSWORD=your-store-password
   ORBYNIX_UPLOAD_KEY_ALIAS=orbynix-release
   ORBYNIX_UPLOAD_KEY_PASSWORD=your-key-password
   ```

3. **Wire the release signing config in `android/app/build.gradle`**

   Inside `android { signingConfigs { ... } }`:

   ```gradle
   release {
       if (project.hasProperty('ORBYNIX_UPLOAD_STORE_FILE')) {
           storeFile file(ORBYNIX_UPLOAD_STORE_FILE)
           storePassword ORBYNIX_UPLOAD_STORE_PASSWORD
           keyAlias ORBYNIX_UPLOAD_KEY_ALIAS
           keyPassword ORBYNIX_UPLOAD_KEY_PASSWORD
       }
   }
   ```

   And inside `buildTypes { release { ... } }`:

   ```gradle
   signingConfig signingConfigs.release
   ```

   *(Note: if you run `npx expo prebuild --platform android --clean`, re-apply this snippet or add a custom Expo config plugin.)*

4. **Build the signed release APK**

   ```powershell
   cd android
   .\gradlew.bat assembleRelease
   ```

   Output APK: `android\app\build\outputs\apk\release\app-release.apk`

5. **Verify `variant: release` uses `config: release` (NOT debug)**

   ```powershell
   .\gradlew.bat signingReport | Select-String -Context 0,3 "Variant: release"
   ```

   Confirm `Config: release` and the `SHA-256` fingerprint matches your keystore (not `debug.keystore`).

6. **Compute the APK SHA-256 checksum & file size**

   Windows PowerShell:

   ```powershell
   $apk = "android\app\build\outputs\apk\release\app-release.apk"
   (Get-FileHash $apk -Algorithm SHA256).Hash.ToLower()
   [math]::Round((Get-Item $apk).Length / 1MB, 1)
   ```

   macOS / Linux:

   ```bash
   sha256sum android/app/build/outputs/apk/release/app-release.apk
   ```

7. **Publish via `/download` + `version.json`**

   - Upload `app-release.apk` to Cloudflare R2, Supabase Storage, or a CDN bucket (do **not** commit `.apk` to Git).
   - Update `ORBYNIX_frontend-/public/version.json` with `latestVersionName`, `latestVersionCode`, `apkUrl`, `sha256`, `fileSizeMb`, `releaseDate`, and `releaseNotes`.
   - Deploy `ORBYNIX_frontend-`. Set `NEXT_PUBLIC_APK_DOWNLOAD_URL` in Cloudflare env vars if you prefer overriding `apkUrl` via environment variable.
   - Increment `APP_VERSION` and `ANDROID_VERSION_CODE` in `mobile/app.config.ts` on every subsequent release so `UpdateBanner` triggers properly.

## Automated GitHub Actions APK Build

Every push to `main` under `mobile/**` (or manual run under **Actions → Build & Publish Android APK**) builds `orbynix-v<version>-b<code>.apk`, publishes it to GitHub Releases, and updates `public/version.json` with its direct HTTPS URL and SHA-256 checksum automatically.

## EAS APK Alternative (No Google Play Required)

`eas.json` is preconfigured with `"android": { "buildType": "apk" }` for `development`, `preview`, and `production`:

```bash
npx eas-cli build --platform android --profile preview
```
