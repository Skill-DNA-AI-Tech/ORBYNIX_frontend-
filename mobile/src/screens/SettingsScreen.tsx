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
  APP_VERSION_CODE,
  APP_VERSION_NAME,
  DOWNLOAD_PAGE_URL,
  SITE_URL,
} from '@/config/env';
import {
  PageHeading,
  PrimaryButton,
  ScreenHeader,
  SectionCard,
  StatusPill,
} from '@/components/Ui';
import { colors, radii, spacing } from '@/theme/tokens';

export function SettingsScreen() {
  const navigation = useNavigation();
  const { session, signOut } = useAuth();
  const [checking, setChecking] = useState(false);

  const handleCheckUpdate = async () => {
    if (!SITE_URL) {
      Alert.alert(
        'Website URL not set',
        'Set EXPO_PUBLIC_SITE_URL to your deployed website to check /version.json for APK updates.',
      );
      return;
    }
    setChecking(true);
    try {
      const manifest = await fetchVersionManifest();
      if (!manifest) {
        Alert.alert(
          'Unable to check updates',
          'Could not reach /version.json right now. Please try again later.',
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
          eyebrow="Make ORBYNIX yours"
          title="Settings"
          description="Manage workspace preferences, permissions, app updates, and session security."
        />

        <SectionCard title="Active account" subtitle="Stored securely via Android Keystore">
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
            <StatusPill label={session?.role ?? 'member'} tone="blue" />
          </View>
          <View style={[styles.kvRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.kvKey}>Company</Text>
            <Text style={styles.kvValue}>
              {session?.companyName || 'Workspace'} ({(session?.businessModel || 'corporate_office').replace('_', ' ')})
            </Text>
          </View>
        </SectionCard>

        <SectionCard
          title="Android app & updates"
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
            <Text style={styles.kvKey}>API base URL</Text>
            <Text numberOfLines={1} style={[styles.kvValue, { maxWidth: '62%' }]}>
              {API_BASE_URL || 'Not configured'}
            </Text>
          </View>
          <View style={[styles.kvRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.kvKey}>Update feed</Text>
            <Text numberOfLines={1} style={[styles.kvValue, { maxWidth: '62%' }]}>
              {SITE_URL ? `${SITE_URL}/version.json` : 'Not configured'}
            </Text>
          </View>

          <View style={styles.btnStack}>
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
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    padding: spacing.base,
    paddingBottom: spacing.xxl,
  },
  kvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  kvKey: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  kvValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  btnStack: {
    marginTop: spacing.base,
    gap: 10,
  },
});
