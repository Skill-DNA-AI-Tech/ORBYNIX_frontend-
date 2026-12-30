import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Logo } from '@/components/Logo';
import { BellIcon, ChevronLeftIcon, SearchIcon } from '@/components/AppIcons';
import { initialsFromName, useAuth } from '@/auth/AuthContext';
import type { RootStackParamList } from '@/types/navigation';
import { accentPalette, colors, radii, shadows, spacing, type AccentTone } from '@/theme/tokens';

export const TopInsetHandledContext = React.createContext(false);

export function ScreenHeader({
  title,
  showBack = false,
  onBack,
  rightSlot,
  showQuickActions = true,
}: {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  showQuickActions?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const topHandled = React.useContext(TopInsetHandledContext);
  const { session } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const initials = initialsFromName(session?.displayName ?? 'ORBYNIX');
  const tenantLabel = session?.companyName || 'Workspace';
  const roleLabel = session?.isSuperAdmin
    ? 'Super Admin'
    : (session?.role || 'member').replace(/_/g, ' ');

  return (
    <View
      style={[
        styles.header,
        { paddingTop: topHandled ? 10 : Math.max(insets.top, 8) + 8 },
      ]}
    >
      <View style={styles.headerLeft}>
        {showBack ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
          >
            <ChevronLeftIcon color={colors.ink} size={18} />
          </Pressable>
        ) : (
          <Logo size="sm" />
        )}
        {title && showBack ? (
          <View style={{ flexShrink: 1 }}>
            <Text numberOfLines={1} style={styles.headerTitle}>
              {title}
            </Text>
          </View>
        ) : session ? (
          <View style={styles.tenantChip}>
            <Text numberOfLines={1} style={styles.tenantName}>
              {tenantLabel}
            </Text>
            <Text numberOfLines={1} style={styles.tenantRole}>
              {roleLabel}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.headerRight}>
        {rightSlot}
        {!showBack && showQuickActions ? (
          <>
            <Pressable
              onPress={() => navigation.navigate('GlobalSearch')}
              accessibilityRole="button"
              accessibilityLabel="Global search"
              hitSlop={6}
              style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.65 }]}
            >
              <SearchIcon color={colors.ink} size={17} />
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate('Inbox')}
              accessibilityRole="button"
              accessibilityLabel="Unified inbox"
              hitSlop={6}
              style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.65 }]}
            >
              <BellIcon color={colors.ink} size={17} />
            </Pressable>
          </>
        ) : null}
        <Pressable
          onPress={() => navigation.navigate('Settings')}
          accessibilityRole="button"
          accessibilityLabel="Open settings"
          style={styles.avatar}
        >
          <Text style={styles.avatarText}>{initials}</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function SkeletonCard({ lines = 2 }: { lines?: number }) {
  return (
    <View style={styles.skeletonCard}>
      <View style={[styles.skeletonLine, { width: '42%', height: 10 }]} />
      {Array.from({ length: lines }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.skeletonLine,
            { width: idx === lines - 1 ? '68%' : '92%', height: 14, marginTop: 10 },
          ]}
        />
      ))}
    </View>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <View style={styles.headingWrap}>
      <View style={{ flex: 1 }}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.pageTitle}>{title}</Text>
        {description ? <Text style={styles.pageDesc}>{description}</Text> : null}
      </View>
      {action ? <View style={{ marginTop: spacing.md }}>{action}</View> : null}
    </View>
  );
}

export function KpiCard({
  label,
  value,
  change,
  note,
  accent = 'blue',
  style,
}: {
  label: string;
  value: string;
  change: string;
  note: string;
  accent?: AccentTone;
  style?: ViewStyle;
}) {
  const palette = accentPalette[accent];
  return (
    <View style={[styles.kpiCard, style]}>
      <View style={styles.kpiTop}>
        <Text numberOfLines={1} style={styles.kpiLabel}>
          {label}
        </Text>
        <View style={[styles.badge, { backgroundColor: palette.bg }]}>
          <Text style={[styles.badgeText, { color: palette.text }]}>{change}</Text>
        </View>
      </View>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiNote}>{note}</Text>
    </View>
  );
}

export function SectionCard({
  title,
  subtitle,
  actionLabel,
  onAction,
  children,
  style,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return (
    <View style={[styles.sectionCard, style]}>
      <View style={styles.sectionHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>{title}</Text>
          {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
        </View>
        {actionLabel && onAction ? (
          <Pressable onPress={onAction} hitSlop={8}>
            <Text style={styles.sectionAction}>{actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={{ marginTop: spacing.base }}>{children}</View>
    </View>
  );
}

export function StatusPill({ label, tone = 'blue' }: { label: string; tone?: AccentTone }) {
  const palette = accentPalette[tone];
  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      <Text style={[styles.pillText, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

export function ApiStatusBadge({
  loading,
  live,
  error,
}: {
  loading: boolean;
  live: boolean;
  error: string | null;
}) {
  const label = loading ? 'Connecting…' : live ? 'Live API' : 'API unavailable';
  const active = loading || live;

  return (
    <View style={styles.statusRow}>
      <View
        style={[
          styles.apiPill,
          { backgroundColor: active ? colors.greenSoft : colors.slateSoft },
        ]}
      >
        <View
          style={[
            styles.statusDot,
            { backgroundColor: active ? colors.greenDot : colors.slateDot },
          ]}
        />
        <Text
          style={[
            styles.apiPillText,
            { color: active ? colors.greenText : colors.slateText },
          ]}
        >
          {label}
        </Text>
      </View>
      {error ? <Text style={styles.apiErrorText}>{error}</Text> : null}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  tone = 'electric',
  loading = false,
  disabled = false,
  style,
}: {
  label: string;
  onPress: () => void;
  tone?: 'electric' | 'ink' | 'outline';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const bg =
    tone === 'electric'
      ? colors.electric
      : tone === 'ink'
        ? colors.ink
        : colors.surface;
  const textColor = tone === 'outline' ? colors.ink : colors.textOnDark;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        tone === 'electric' && shadows.button,
        tone === 'outline' && styles.buttonOutline,
        { backgroundColor: bg, opacity: disabled || loading ? 0.6 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <Text style={[styles.buttonText, { color: textColor }]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function EmptyState({
  headline,
  body,
}: {
  headline?: string;
  body: string;
}) {
  return (
    <View style={styles.emptyBox}>
      {headline ? <Text style={styles.emptyHeadline}>{headline}</Text> : null}
      <Text style={styles.emptyBody}>{body}</Text>
    </View>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.errorBanner}>
      <Text style={styles.errorBannerText}>{message}</Text>
      {onRetry ? (
        <Pressable onPress={onRetry} hitSlop={8}>
          <Text style={styles.errorRetry}>Retry</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function InfoBanner({ text }: { text: string }) {
  return (
    <View style={styles.infoBanner}>
      <Text style={styles.infoBannerText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
    flex: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.textOnDark,
    fontSize: 12,
    fontWeight: '800',
  },
  headingWrap: {
    marginBottom: spacing.base,
  },
  eyebrow: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.electric,
  },
  pageTitle: {
    marginTop: 6,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.6,
    color: colors.ink,
  },
  pageDesc: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  kpiCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.base,
    ...shadows.card,
  },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  kpiLabel: {
    flex: 1,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: colors.textMuted,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.sm,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '900',
  },
  kpiValue: {
    marginTop: 14,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.4,
    color: colors.ink,
  },
  kpiNote: {
    marginTop: 4,
    fontSize: 11,
    lineHeight: 15,
    color: colors.textMuted,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    ...shadows.card,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
  },
  sectionSubtitle: {
    marginTop: 3,
    fontSize: 12,
    color: colors.textMuted,
  },
  sectionAction: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.electric,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  pillText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.base,
  },
  apiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  apiPillText: {
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  apiErrorText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.orangeText,
    flexShrink: 1,
  },
  button: {
    borderRadius: radii.lg,
    paddingHorizontal: 18,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonOutline: {
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '800',
  },
  emptyBox: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyHeadline: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
    textAlign: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.orangeBorder,
    backgroundColor: colors.orangeSoft,
    padding: 14,
    marginBottom: spacing.base,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.orangeDark,
  },
  errorRetry: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.orangeDark,
    textDecorationLine: 'underline',
  },
  infoBanner: {
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.blueBorder,
    backgroundColor: colors.blueSoft,
    padding: spacing.base,
  },
  infoBannerText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.blueDark,
  },
  tenantChip: {
    flexShrink: 1,
    paddingLeft: 8,
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
  },
  tenantName: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.ink,
  },
  tenantRole: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'capitalize',
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.base,
  },
  skeletonLine: {
    borderRadius: radii.sm,
    backgroundColor: colors.slateSoft,
  },
});
