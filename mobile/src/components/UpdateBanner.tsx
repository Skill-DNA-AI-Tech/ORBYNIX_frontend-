import React, { useEffect, useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { fetchVersionManifest } from '@/api/endpoints';
import { APP_ENV, APP_VERSION_CODE, APP_VERSION_NAME, DOWNLOAD_PAGE_URL } from '@/config/env';
import type { VersionManifest } from '@/types/api';
import { colors, radii, spacing } from '@/theme/tokens';

/**
 * Launch update checker comparing installed versionCode against live release metadata
 * (/api/v1/app-release/latest with fallback to /version.json).
 * - When latestVersionCode > installed: shows dismissible update banner.
 * - When installed < minSupportedVersionCode: shows blocking update modal.
 * Hands off safely to system browser (/download) — never requests REQUEST_INSTALL_PACKAGES.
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

  if (!manifest || manifest.latestVersionCode <= APP_VERSION_CODE) {
    return null;
  }

  const isBelowMin = APP_VERSION_CODE < manifest.minSupportedVersionCode;
  if (dismissed && !isBelowMin) {
    return null;
  }

  const openDownloadPage = () => {
    const targetUrl = DOWNLOAD_PAGE_URL || manifest.apkUrl;
    if (targetUrl) {
      void Linking.openURL(targetUrl);
    }
  };

  const showModal = isBelowMin || detailsOpen;

  return (
    <>
      {!isBelowMin ? (
        <View style={styles.banner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>
              New version available · v{manifest.latestVersionName}
            </Text>
            <Text style={styles.sub}>
              Installed: v{APP_VERSION_NAME} ({APP_VERSION_CODE}) → Build {manifest.latestVersionCode}
              {manifest.environment ? ` · ${manifest.environment}` : ''}
            </Text>
          </View>
          <View style={styles.actions}>
            <Pressable onPress={() => setDetailsOpen(true)} style={styles.secondaryBtn}>
              <Text style={styles.secondaryText}>Notes</Text>
            </Pressable>
            <Pressable onPress={openDownloadPage} style={styles.primaryBtn}>
              <Text style={styles.primaryText}>Update</Text>
            </Pressable>
            <Pressable
              onPress={() => setDismissed(true)}
              accessibilityLabel="Dismiss update banner"
              hitSlop={8}
            >
              <Text style={styles.dismissText}>×</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <Modal
        visible={showModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isBelowMin) setDetailsOpen(false);
        }}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalEyebrow}>
              {isBelowMin ? 'Required Update' : 'ORBYNIX for Android'}
            </Text>
            <Text style={styles.modalTitle}>
              Version {manifest.latestVersionName} (build {manifest.latestVersionCode})
            </Text>
            <Text style={styles.modalMeta}>
              {manifest.releasedAt || manifest.releaseDate
                ? `Released ${manifest.releasedAt || manifest.releaseDate}`
                : 'Latest release'}
              {manifest.fileSizeMb ? ` · ${manifest.fileSizeMb.toFixed(1)} MB` : ''}
              {` · Env: ${manifest.environment || APP_ENV}`}
              {manifest.gitCommit ? ` · ${manifest.gitCommit.slice(0, 7)}` : ''}
            </Text>

            {isBelowMin ? (
              <View style={styles.urgentNote}>
                <Text style={styles.urgentNoteText}>
                  Your installed build ({APP_VERSION_CODE}) is older than the minimum supported build ({manifest.minSupportedVersionCode}). Please update to keep data synced with Web.
                </Text>
              </View>
            ) : null}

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
              Tapping Download Update opens the download page in your browser. If Android prompts, allow your browser under &ldquo;Install unknown apps&rdquo; to update cleanly in place.
            </Text>

            <View style={styles.modalButtons}>
              {!isBelowMin ? (
                <Pressable onPress={() => setDetailsOpen(false)} style={styles.modalClose}>
                  <Text style={styles.modalCloseText}>Later</Text>
                </Pressable>
              ) : null}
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
  title: { fontSize: 12, fontWeight: '800', color: colors.ink },
  sub: { fontSize: 11, color: colors.textSecondary, marginTop: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: colors.blueBorder,
    borderRadius: radii.sm,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  secondaryText: { fontSize: 11, fontWeight: '700', color: colors.electric },
  primaryBtn: {
    backgroundColor: colors.electric,
    borderRadius: radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  primaryText: { fontSize: 11, fontWeight: '800', color: colors.textOnDark },
  dismissText: { fontSize: 18, fontWeight: '700', color: colors.textMuted, paddingLeft: 4 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 23, 50, 0.65)',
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
  modalTitle: { marginTop: 6, fontSize: 20, fontWeight: '900', color: colors.ink },
  modalMeta: { marginTop: 4, fontSize: 12, color: colors.textMuted },
  urgentNote: {
    marginTop: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.orangeBorder,
    backgroundColor: colors.orangeSoft,
    padding: spacing.md,
  },
  urgentNoteText: { fontSize: 12, lineHeight: 18, fontWeight: '600', color: colors.orangeDark },
  notesList: {
    marginTop: spacing.base,
    gap: 6,
    backgroundColor: colors.canvas,
    borderRadius: radii.lg,
    padding: spacing.md,
  },
  noteItem: { fontSize: 13, lineHeight: 19, color: colors.ink },
  modalHint: { marginTop: spacing.md, fontSize: 12, lineHeight: 17, color: colors.textSecondary },
  modalButtons: { marginTop: spacing.lg, flexDirection: 'row', gap: 10 },
  modalClose: {
    flex: 1,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCloseText: { fontSize: 13, fontWeight: '700', color: colors.textSecondary },
  modalDownload: {
    flex: 1.4,
    borderRadius: radii.lg,
    backgroundColor: colors.electric,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalDownloadText: { fontSize: 13, fontWeight: '800', color: colors.textOnDark },
});
