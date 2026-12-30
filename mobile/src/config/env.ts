import Constants from 'expo-constants';

type ExtraConfig = {
  apiBaseUrl?: string;
  siteUrl?: string;
  appEnv?: string;
  gitCommit?: string;
  versionCode?: number;
};

const extra = (Constants.expoConfig?.extra ?? {}) as ExtraConfig;

function stripTrailingSlash(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function inferAppEnv(explicitEnv: string, apiUrl: string): 'production' | 'staging' | 'local' {
  const normalized = explicitEnv.trim().toLowerCase();
  if (normalized === 'production' || normalized === 'staging' || normalized === 'local') {
    return normalized;
  }
  const lowerUrl = apiUrl.toLowerCase();
  if (
    lowerUrl.includes('localhost') ||
    lowerUrl.includes('127.0.0.1') ||
    lowerUrl.includes('10.0.2.2')
  ) {
    return 'local';
  }
  if (lowerUrl.includes('staging') || lowerUrl.includes('dev.')) {
    return 'staging';
  }
  return 'production';
}

/**
 * Single configurable API base URL matching the website backend.
 * Reads EXPO_PUBLIC_API_BASE_URL (inlined by Expo/Metro at bundle time)
 * with app.config.ts `extra.apiBaseUrl` as fallback.
 */
export const API_BASE_URL = stripTrailingSlash(
  process.env.EXPO_PUBLIC_API_BASE_URL || extra.apiBaseUrl || '',
);

/**
 * Deployed ORBYNIX website URL used for:
 *   - Fetching /version.json on launch
 *   - Opening /download in the system browser for APK updates
 */
export const SITE_URL = stripTrailingSlash(
  process.env.EXPO_PUBLIC_SITE_URL || extra.siteUrl || '',
);

export const APP_ENV = inferAppEnv(
  process.env.EXPO_PUBLIC_APP_ENV || extra.appEnv || '',
  API_BASE_URL,
);

export const GIT_COMMIT = (
  process.env.EXPO_PUBLIC_GIT_COMMIT || extra.gitCommit || ''
).trim();

export const APP_VERSION_NAME = Constants.expoConfig?.version ?? '1.0.0';

export const APP_VERSION_CODE =
  Constants.expoConfig?.android?.versionCode ?? extra.versionCode ?? 1;

export const VERSION_CHECK_URL = SITE_URL ? `${SITE_URL}/version.json` : '';
export const DOWNLOAD_PAGE_URL = SITE_URL ? `${SITE_URL}/download` : '';
