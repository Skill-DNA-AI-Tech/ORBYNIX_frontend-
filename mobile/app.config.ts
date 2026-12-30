import type { ExpoConfig } from 'expo/config';

const APP_VERSION = '1.0.0';
const ANDROID_VERSION_CODE = 1;

const config: ExpoConfig = {
  name: 'ORBYNIX',
  slug: 'orbynix',
  version: APP_VERSION,
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  scheme: 'orbynix',
  icon: './assets/icon.png',
  backgroundColor: '#f7f9fc',
  newArchEnabled: true,
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#0a1732',
  },
  android: {
    package: 'com.skilldna.orbynix',
    versionCode: ANDROID_VERSION_CODE,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#0a1732',
    },
    softwareKeyboardLayoutMode: 'resize',
    permissions: ['android.permission.INTERNET'],
    blockedPermissions: [
      'android.permission.REQUEST_INSTALL_PACKAGES',
      'com.google.android.gms.permission.AD_ID',
    ],
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.skilldna.orbynix',
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: ['expo-secure-store', 'expo-asset'],
  extra: {
    apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? '',
    siteUrl: process.env.EXPO_PUBLIC_SITE_URL ?? '',
    appEnv: process.env.EXPO_PUBLIC_APP_ENV ?? '',
    gitCommit: process.env.EXPO_PUBLIC_GIT_COMMIT ?? '',
    versionCode: ANDROID_VERSION_CODE,
  },
};

export default config;
