import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '@/auth/AuthContext';
import type { RootStackParamList } from '@/types/navigation';
import {
  BoxIcon,
  CalendarIcon,
  ChartIcon,
  ChevronRightIcon,
  InboxIcon,
  SettingsIcon,
  SparkleIcon,
  UsersIcon,
} from '@/components/AppIcons';
import { PageHeading, PrimaryButton, ScreenHeader, SectionCard } from '@/components/Ui';
import { colors, radii, spacing } from '@/theme/tokens';

type Nav = NativeStackNavigationProp<RootStackParamList>;

interface MenuRow {
  label: string;
  subtitle: string;
  icon: React.ReactNode;
  onPress: () => void;
}

export function MoreMenuScreen() {
  const navigation = useNavigation<Nav>();
  const { signOut } = useAuth();

  const workspaceItems: MenuRow[] = [
    {
      label: 'Calendar',
      subtitle: 'Upcoming production events',
      icon: <CalendarIcon color={colors.purpleText} size={18} />,
      onPress: () => navigation.navigate('Calendar'),
    },
    {
      label: 'Inbox',
      subtitle: 'Email integration setup',
      icon: <InboxIcon color={colors.electric} size={18} />,
      onPress: () => navigation.navigate('Inbox'),
    },
    {
      label: 'Finance',
      subtitle: 'Pending production table',
      icon: <ChartIcon color={colors.greenText} size={18} />,
      onPress: () => navigation.navigate('ModulePlaceholder', { section: 'Finance' }),
    },
    {
      label: 'Inventory',
      subtitle: 'Pending production table',
      icon: <BoxIcon color={colors.orangeText} size={18} />,
      onPress: () => navigation.navigate('ModulePlaceholder', { section: 'Inventory' }),
    },
    {
      label: 'Employees',
      subtitle: 'Pending production table',
      icon: <UsersIcon color={colors.electric} size={18} />,
      onPress: () => navigation.navigate('ModulePlaceholder', { section: 'Employees' }),
    },
    {
      label: 'AI Assistant',
      subtitle: 'Your intelligent co-pilot',
      icon: <SparkleIcon color={colors.purpleText} size={18} />,
      onPress: () => navigation.navigate('ModulePlaceholder', { section: 'AI Assistant' }),
    },
  ];

  return (
    <View style={styles.screen}>
      <ScreenHeader />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PageHeading
          eyebrow="Manage"
          title="All modules"
          description="Navigate every ORBYNIX workspace section from your phone."
        />

        <SectionCard title="Modules" subtitle="Same routes as the ORBYNIX website">
          <View style={{ gap: 8 }}>
            {workspaceItems.map((item) => (
              <Pressable
                key={item.label}
                onPress={item.onPress}
                style={({ pressed }) => [
                  styles.row,
                  pressed && { backgroundColor: colors.surfaceMuted },
                ]}
              >
                <View style={styles.iconTile}>{item.icon}</View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowLabel}>{item.label}</Text>
                  <Text style={styles.rowSub}>{item.subtitle}</Text>
                </View>
                <ChevronRightIcon color={colors.textFaint} />
              </Pressable>
            ))}
          </View>
        </SectionCard>

        <SectionCard
          title="System"
          subtitle="App version, updates & preferences"
          style={{ marginTop: spacing.base }}
        >
          <Pressable
            onPress={() => navigation.navigate('Settings')}
            style={({ pressed }) => [
              styles.row,
              pressed && { backgroundColor: colors.surfaceMuted },
            ]}
          >
            <View style={styles.iconTile}>
              <SettingsIcon color={colors.ink} size={18} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Settings</Text>
              <Text style={styles.rowSub}>Account, API URL, APK updates</Text>
            </View>
            <ChevronRightIcon color={colors.textFaint} />
          </Pressable>
        </SectionCard>

        <View style={styles.promoCard}>
          <View style={styles.promoIcon}>
            <SparkleIcon color={colors.textOnDark} size={16} />
          </View>
          <Text style={styles.promoTitle}>Unlock smarter work</Text>
          <Text style={styles.promoBody}>Let ORBYNIX automate the busywork.</Text>
          <Pressable
            onPress={() =>
              navigation.navigate('ModulePlaceholder', { section: 'AI Assistant' })
            }
            style={styles.promoBtn}
          >
            <Text style={styles.promoBtnText}>Explore AI assistant</Text>
          </Pressable>
        </View>

        <PrimaryButton
          label="Sign out"
          tone="outline"
          onPress={() => void signOut()}
          style={{ marginTop: spacing.base }}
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 12,
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.slateSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  rowSub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
  },
  promoCard: {
    marginTop: spacing.base,
    borderRadius: radii.xl,
    backgroundColor: colors.ink,
    padding: spacing.lg,
  },
  promoIcon: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    backgroundColor: colors.electric,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  promoTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textOnDark,
  },
  promoBody: {
    marginTop: 4,
    fontSize: 12,
    color: colors.textOnDarkMuted,
  },
  promoBtn: {
    marginTop: 14,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingVertical: 10,
    alignItems: 'center',
  },
  promoBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textOnDark,
  },
});
