import React, { useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { fetchVersionManifest } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthContext';
import {
  API_BASE_URL,
  APP_ENV,
  APP_VERSION_CODE,
  APP_VERSION_NAME,
  DOWNLOAD_PAGE_URL,
  GIT_COMMIT,
  SITE_URL,
} from '@/config/env';
import {
  PageHeading,
  PrimaryButton,
  ScreenHeader,
  SectionCard,
  StatusPill,
} from '@/components/Ui';
import { colors, spacing } from '@/theme/tokens';

export function SettingsScreen() {
  const navigation = useNavigation();
  const { session, lastSyncedAt, signOut, clearCacheAndSync } = useAuth();
  const [checking, setChecking] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      await clearCacheAndSync();
      Alert.alert('Synced', 'Local session cache cleared and refreshed from the backend.');
    } catch (err) {
      Alert.alert('Sync failed', err instanceof Error ? err.message : 'Unable to reach backend.');
    } finally {
      setSyncing(false);
    }
  };

  const handleCheckUpdate = async () => {
    if (!SITE_URL && !API_BASE_URL) {
      Alert.alert(
        'Update URL not set',
        'Set EXPO_PUBLIC_SITE_URL or EXPO_PUBLIC_API_BASE_URL to check for APK updates.',
      );
      return;
    }
    setChecking(true);
    try {
      const manifest = await fetchVersionManifest();
      if (!manifest) {
        Alert.alert(
          'Unable to check updates',
          'Could not reach /api/v1/app-release/latest or /version.json right now.',
        );
        return;
      }
      if (manifest.latestVersionCode > APP_VERSION_CODE) {
        Alert.alert(
          `Update available: v${manifest.latestVersionName}`,
          `Installed build: ${APP_VERSION_CODE}\nLatest build: ${manifest.latestVersionCode}\n\nOpen the website download page in your browser?`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Open Download Page',
              onPress: () => {
                const target = DOWNLOAD_PAGE_URL || manifest.apkUrl;
                if (target) void Linking.openURL(target);
              },
            },
          ],
        );
      } else {
        Alert.alert(
          'Up to date',
          `You are running the latest ORBYNIX Android build (v${APP_VERSION_NAME}, build ${APP_VERSION_CODE}).`,
        );
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Settings" showBack onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PageHeading
          eyebrow="Workspace & diagnostics"
          title="Settings"
          description="Verify your active tenant, environment, build version, and cache sync state."
        />

        <SectionCard title="Active tenant & account" subtitle="Chunked hardware-encrypted session">
          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Name</Text>
            <Text style={styles.kvValue}>{session?.displayName ?? '—'}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Email</Text>
            <Text style={styles.kvValue}>{session?.email ?? '—'}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Role</Text>
            <StatusPill
              label={session?.isSuperAdmin ? 'super admin' : (session?.role ?? 'member').replace(/_/g, ' ')}
              tone="blue"
            />
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Company</Text>
            <Text numberOfLines={1} style={[styles.kvValue, { maxWidth: '62%' }]}>
              {session?.companyName || 'Workspace'}
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Business model</Text>
            <Text style={styles.kvValue}>
              {(session?.businessModel || 'corporate_office').replace(/_/g, ' ')}
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Tenant ID</Text>
            <Text numberOfLines={1} style={[styles.kvValue, { maxWidth: '60%', fontSize: 11 }]}>
              {session?.tenantId || '—'}
            </Text>
          </View>
          <View style={[styles.kvRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.kvKey}>Enabled cards</Text>
            <Text style={styles.kvValue}>
              {session?.allowedCards.filter((c) => c.is_enabled && c.can_view).length ?? 0} live
            </Text>
          </View>
        </SectionCard>

        <SectionCard
          title="Android build & environment"
          subtitle="Direct APK distribution (no Google Play required)"
          style={{ marginTop: spacing.base }}
        >
          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Version</Text>
            <Text style={styles.kvValue}>
              v{APP_VERSION_NAME} (build {APP_VERSION_CODE})
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Environment</Text>
            <StatusPill
              label={APP_ENV}
              tone={APP_ENV === 'production' ? 'green' : 'amber'}
            />
          </View>
          {GIT_COMMIT ? (
            <View style={styles.kvRow}>
              <Text style={styles.kvKey}>Commit</Text>
              <Text style={styles.kvValue}>{GIT_COMMIT.slice(0, 7)}</Text>
            </View>
          ) : null}
          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Last synced</Text>
            <Text style={styles.kvValue}>
              {lastSyncedAt
                ? new Date(lastSyncedAt).toLocaleTimeString([], {
                    hour: 'numeric',
                    minute: '2-digit',
                    second: '2-digit',
                  })
                : 'Not yet'}
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>API base URL</Text>
            <Text numberOfLines={1} style={[styles.kvValue, { maxWidth: '62%', fontSize: 11 }]}>
              {API_BASE_URL || 'Not configured'}
            </Text>
          </View>
          <View style={[styles.kvRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.kvKey}>Update feed</Text>
            <Text numberOfLines={1} style={[styles.kvValue, { maxWidth: '62%', fontSize: 11 }]}>
              {SITE_URL ? `${SITE_URL}/version.json` : 'API /app-release/latest'}
            </Text>
          </View>

          <View style={styles.btnStack}>
            <PrimaryButton
              label="Clear Local Cache & Sync Now"
              tone="outline"
              loading={syncing}
              onPress={() => void handleSyncNow()}
            />
            <PrimaryButton
              label="Check for Updated APK"
              loading={checking}
              onPress={() => void handleCheckUpdate()}
            />
            {DOWNLOAD_PAGE_URL ? (
              <PrimaryButton
                label="Open /download page in browser"
                tone="outline"
                onPress={() => void Linking.openURL(DOWNLOAD_PAGE_URL)}
              />
            ) : null}
          </View>
        </SectionCard>

        <PrimaryButton
          label="Sign out"
          tone="ink"
          onPress={() => void signOut()}
          style={{ marginTop: spacing.lg }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.base, paddingBottom: spacing.xxl },
  kvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  kvKey: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  kvValue: { fontSize: 13, fontWeight: '700', color: colors.ink },
  btnStack: { marginTop: spacing.base, gap: 10 },
});
