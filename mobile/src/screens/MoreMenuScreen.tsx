import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '@/auth/AuthContext';
import type { RootStackParamList } from '@/types/navigation';
import {
  CalendarIcon,
  ChevronRightIcon,
  InboxIcon,
  SettingsIcon,
  TasksIcon,
  UsersIcon,
} from '@/components/AppIcons';
import { PageHeading, PrimaryButton, ScreenHeader, SectionCard, StatusPill } from '@/components/Ui';
import { colors, radii, spacing } from '@/theme/tokens';

type Nav = NativeStackNavigationProp<RootStackParamList>;

// Strictly keep unbuilt roadmap modules hidden from end-user menus.
const HIDDEN_ROADMAP_MODULES = new Set([
  'finance',
  'inventory',
  'hr_attendance',
  'ai_assistant',
  'workshops',
  'reports',
]);

export function MoreMenuScreen() {
  const navigation = useNavigation<Nav>();
  const { session, signOut, canAccess } = useAuth();

  const items: { key: string; label: string; subtitle: string; icon: React.ReactNode; onPress: () => void }[] = [
    {
      key: 'defects_qa',
      label: 'Defects & QA',
      subtitle: 'Corporate bug lifecycle (Dev / QA)',
      icon: <TasksIcon color={colors.redText} size={18} />,
      onPress: () => navigation.navigate('Defects'),
    },
    {
      key: 'team_members',
      label: 'Team Members',
      subtitle: 'Invite teammates & assign corporate roles',
      icon: <UsersIcon color={colors.electric} size={18} />,
      onPress: () => navigation.navigate('Team'),
    },
    {
      key: 'calendar',
      label: 'Calendar',
      subtitle: 'Shared events, deadlines & meetings',
      icon: <CalendarIcon color={colors.purpleText} size={18} />,
      onPress: () => navigation.navigate('Calendar'),
    },
    {
      key: 'inbox',
      label: 'Inbox',
      subtitle: 'Unified @mentions & activity notifications',
      icon: <InboxIcon color={colors.electric} size={18} />,
      onPress: () => navigation.navigate('Inbox'),
    },
  ].filter(
    (item) =>
      !HIDDEN_ROADMAP_MODULES.has(item.key) &&
      (item.key === 'inbox' || canAccess(item.key, 'view')),
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PageHeading
          eyebrow={session?.companyName || 'Workspace'}
          title="All modules"
          description="Only active, production-backed modules enabled by your admin appear here."
        />

        <View style={{ marginBottom: spacing.base, flexDirection: 'row', gap: 8 }}>
          <StatusPill
            label={session?.isSuperAdmin ? 'Super Admin' : (session?.role || 'member').replace('_', ' ')}
            tone="blue"
          />
          <StatusPill label={(session?.businessModel || 'corporate_office').replace('_', ' ')} tone="slate" />
        </View>

        <SectionCard title="Enabled modules">
          <View style={{ gap: 8 }}>
            {items.map((item) => {
              const dynamicCard = session?.allowedCards.find((c) => c.key === item.key);
              return (
                <Pressable
                  key={item.key}
                  onPress={item.onPress}
                  style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
                >
                  <View style={styles.iconTile}>{item.icon}</View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowLabel}>{dynamicCard?.title || item.label}</Text>
                    <Text style={styles.rowSub}>{dynamicCard?.description || item.subtitle}</Text>
                  </View>
                  <ChevronRightIcon color={colors.textFaint} />
                </Pressable>
              );
            })}
          </View>
        </SectionCard>

        <SectionCard title="System" style={{ marginTop: spacing.base }}>
          <Pressable
            onPress={() => navigation.navigate('Settings')}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
          >
            <View style={styles.iconTile}>
              <SettingsIcon color={colors.ink} size={18} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Settings</Text>
              <Text style={styles.rowSub}>Role, API URL, Updated APK check</Text>
            </View>
            <ChevronRightIcon color={colors.textFaint} />
          </Pressable>
        </SectionCard>

        <PrimaryButton label="Sign out" tone="outline" onPress={() => void signOut()} style={{ marginTop: spacing.base }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.base, paddingBottom: spacing.xxl },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSubtle, padding: 12 },
  iconTile: { width: 36, height: 36, borderRadius: radii.md, backgroundColor: colors.slateSoft, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontSize: 14, fontWeight: '800', color: colors.ink },
  rowSub: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
});
