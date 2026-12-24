import React, { useEffect, useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { fetchVersionManifest } from '@/api/endpoints';
import { APP_VERSION_CODE, APP_VERSION_NAME, DOWNLOAD_PAGE_URL } from '@/config/env';
import type { VersionManifest } from '@/types/api';
import { colors, radii, spacing } from '@/theme/tokens';

/**
 * Non-blocking launch update checker.
 * Fetches `${EXPO_PUBLIC_SITE_URL}/version.json` and prompts testers to open
 * `/download` in the system browser when a newer APK build is available.
 * Never requests REQUEST_INSTALL_PACKAGES or installs APKs inside the app.
 */
export function UpdateBanner() {
  const [manifest, setManifest] = useState<VersionManifest | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchVersionManifest(controller.signal).then((result) => {
      if (!controller.signal.aborted && result) {
        setManifest(result);
      }
    });
    return () => controller.abort();
  }, []);

  if (!manifest || dismissed || manifest.latestVersionCode <= APP_VERSION_CODE) {
    return null;
  }

  const isBelowMin = APP_VERSION_CODE < manifest.minSupportedVersionCode;

  const openDownloadPage = () => {
    const targetUrl = DOWNLOAD_PAGE_URL || manifest.apkUrl;
    if (targetUrl) {
      void Linking.openURL(targetUrl);
    }
  };

  return (
    <>
      <View style={[styles.banner, isBelowMin && styles.bannerUrgent]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, isBelowMin && { color: colors.textOnDark }]}>
            {isBelowMin ? 'Update recommended' : 'New version available'} · v
            {manifest.latestVersionName}
          </Text>
          <Text style={[styles.sub, isBelowMin && { color: colors.textOnDarkMuted }]}>
            Installed: v{APP_VERSION_NAME} ({APP_VERSION_CODE}) → Latest build (
            {manifest.latestVersionCode})
          </Text>
        </View>
        <View style={styles.actions}>
          <Pressable
            onPress={() => setDetailsOpen(true)}
            style={[styles.secondaryBtn, isBelowMin && { borderColor: 'rgba(255,255,255,0.28)' }]}
          >
            <Text style={[styles.secondaryText, isBelowMin && { color: colors.textOnDark }]}>
              Notes
            </Text>
          </Pressable>
          <Pressable onPress={openDownloadPage} style={styles.primaryBtn}>
            <Text style={styles.primaryText}>Update APK (v{manifest.latestVersionName})</Text>
          </Pressable>
          {!isBelowMin ? (
            <Pressable
              onPress={() => setDismissed(true)}
              accessibilityLabel="Dismiss update banner"
              hitSlop={8}
            >
              <Text style={styles.dismissText}>×</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <Modal
        visible={detailsOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailsOpen(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalEyebrow}>ORBYNIX for Android</Text>
            <Text style={styles.modalTitle}>
              Version {manifest.latestVersionName} (build {manifest.latestVersionCode})
            </Text>
            <Text style={styles.modalMeta}>
              {manifest.releaseDate ? `Released ${manifest.releaseDate}` : 'Latest release'}
              {manifest.fileSizeMb ? ` · ${manifest.fileSizeMb.toFixed(1)} MB` : ''}
            </Text>

            {manifest.releaseNotes.length > 0 ? (
              <View style={styles.notesList}>
                {manifest.releaseNotes.map((note, idx) => (
                  <Text key={idx} style={styles.noteItem}>
                    • {note}
                  </Text>
                ))}
              </View>
            ) : null}

            <Text style={styles.modalHint}>
              Tapping Download Update opens the ORBYNIX website download page in your browser.
            </Text>

            <View style={styles.modalButtons}>
              <Pressable onPress={() => setDetailsOpen(false)} style={styles.modalClose}>
                <Text style={styles.modalCloseText}>Later</Text>
              </Pressable>
              <Pressable onPress={openDownloadPage} style={styles.modalDownload}>
                <Text style={styles.modalDownloadText}>Download Update</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: colors.blueSoft,
    borderBottomWidth: 1,
    borderBottomColor: colors.blueBorder,
    paddingHorizontal: spacing.base,
    paddingVertical: 10,
  },
  bannerUrgent: {
    backgroundColor: colors.ink,
    borderBottomColor: colors.ink,
  },
  title: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.ink,
  },
  sub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: colors.blueBorder,
    borderRadius: radii.sm,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  secondaryText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.electric,
  },
  primaryBtn: {
    backgroundColor: colors.electric,
    borderRadius: radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  primaryText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textOnDark,
  },
  dismissText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textMuted,
    paddingLeft: 4,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 23, 50, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.surface,
    borderRadius: radii.xxl,
    padding: spacing.xl,
  },
  modalEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    color: colors.electric,
  },
  modalTitle: {
    marginTop: 6,
    fontSize: 20,
    fontWeight: '900',
    color: colors.ink,
  },
  modalMeta: {
    marginTop: 4,
    fontSize: 12,
    color: colors.textMuted,
  },
  notesList: {
    marginTop: spacing.base,
    gap: 6,
    backgroundColor: colors.canvas,
    borderRadius: radii.lg,
    padding: spacing.md,
  },
  noteItem: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.ink,
  },
  modalHint: {
    marginTop: spacing.md,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  modalButtons: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    gap: 10,
  },
  modalClose: {
    flex: 1,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  modalDownload: {
    flex: 1.4,
    borderRadius: radii.lg,
    backgroundColor: colors.electric,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalDownloadText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textOnDark,
  },
});
