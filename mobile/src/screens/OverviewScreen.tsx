import React, { useCallback, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { orbynixApi } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthContext';
import { useSmartPoll } from '@/hooks/useSmartPoll';
import { API_BASE_URL, APP_ENV } from '@/config/env';
import type { ActionableFocusItem, ActionableOverviewResponse } from '@/types/api';
import type { MainTabParamList, RootStackParamList } from '@/types/navigation';
import {
  ApiStatusBadge,
  EmptyState,
  KpiCard,
  PageHeading,
  ScreenHeader,
  SectionCard,
  SkeletonCard,
  StatusPill,
} from '@/components/Ui';
import { colors, radii, spacing } from '@/theme/tokens';

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Overview'>,
  NativeStackNavigationProp<RootStackParamList>
>;

interface OverviewState {
  loading: boolean;
  live: boolean;
  error: string | null;
  data: ActionableOverviewResponse | null;
}

function formatNumber(value: number | undefined | null): string {
  return value === undefined || value === null ? '—' : Math.round(value).toLocaleString('en-US');
}

export function OverviewScreen() {
  const navigation = useNavigation<Nav>();
  const { session, lastSyncedAt, refreshProfile, canAccess } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [state, setState] = useState<OverviewState>({
    loading: Boolean(API_BASE_URL),
    live: false,
    error: API_BASE_URL ? null : 'Production API URL is not configured.',
    data: null,
  });

  const canCustomers = canAccess('customers_crm', 'view');
  const canTasks = canAccess('projects_tasks', 'view');
  const canDefects = canAccess('defects_qa', 'view');
  const canCalendar = canAccess('calendar', 'view');

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!API_BASE_URL) {
      setState({
        loading: false,
        live: false,
        error: 'Production API URL is not configured.',
        data: null,
      });
      return;
    }

    const [healthRes, actionableRes] = await Promise.allSettled([
      orbynixApi.health(signal),
      orbynixApi.actionableOverview(signal),
    ]);

    if (signal?.aborted) return;

    if (actionableRes.status === 'fulfilled') {
      setState({
        loading: false,
        live: healthRes.status === 'fulfilled',
        error: null,
        data: actionableRes.value,
      });
      return;
    }

    // Graceful fallback if Phase 2 migration endpoint isn't deployed yet
    try {
      const legacy = await orbynixApi.overview(signal);
      if (signal?.aborted) return;
      setState({
        loading: false,
        live: healthRes.status === 'fulfilled',
        error: null,
        data: {
          metrics: legacy.metrics,
          focus: legacy.focus,
          focus_items: (legacy.focus ?? []).map((title, idx) => ({
            id: `legacy-${idx}`,
            kind: title.toLowerCase().includes('defect') || title.toLowerCase().includes('bug')
              ? 'defect'
              : title.toLowerCase().includes('customer')
                ? 'crm'
                : 'task',
            title,
            subtitle: 'Tap to open module',
            href: '/',
          })),
        },
      });
    } catch {
      if (signal?.aborted) return;
      setState({
        loading: false,
        live: healthRes.status === 'fulfilled',
        error: 'Live overview metrics are temporarily unavailable.',
        data: null,
      });
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.allSettled([refreshProfile(), load()]);
  }, [load, refreshProfile]);

  useSmartPoll(refreshAll, 15000);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshAll();
    setRefreshing(false);
  }, [refreshAll]);

  const metrics = state.data?.metrics ?? {};
  const focusItems = state.data?.focus_items ?? [];

  const handleFocusPress = (item: ActionableFocusItem) => {
    if (item.kind === 'defect' && canDefects) {
      navigation.navigate('Defects');
      return;
    }
    if (item.kind === 'event' && canCalendar) {
      navigation.navigate('Calendar');
      return;
    }
    if (item.kind === 'crm' && canCustomers) {
      navigation.navigate('Customers');
      return;
    }
    if (canTasks) {
      navigation.navigate('Tasks');
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.electric]}
            tintColor={colors.electric}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <PageHeading
          eyebrow={`${session?.companyName || 'Workspace'} · ${session?.isSuperAdmin ? 'SUPER ADMIN' : (session?.role || 'member').replace(/_/g, ' ').toUpperCase()}`}
          title="My command center"
          description={
            lastSyncedAt
              ? `Synced ${new Date(lastSyncedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })} · ${APP_ENV.toUpperCase()}`
              : 'Actionable role-scoped KPIs synced live with Web.'
          }
        />

        <View style={styles.statusWrap}>
          <ApiStatusBadge loading={state.loading} live={state.live} error={state.error} />
          <StatusPill label={APP_ENV} tone={APP_ENV === 'production' ? 'green' : 'amber'} />
        </View>

        {state.loading ? (
          <View style={{ gap: 12 }}>
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
            <SkeletonCard lines={3} />
          </View>
        ) : (
          <>
            <View style={styles.kpiGrid}>
              {canTasks ? (
                <Pressable onPress={() => navigation.navigate('Tasks')} style={styles.kpiItem}>
                  <KpiCard
                    label="My open tasks"
                    value={formatNumber(metrics.my_open_tasks ?? metrics.open_tasks)}
                    change={metrics.overdue_items ? `${metrics.overdue_items} overdue` : 'On track'}
                    note="Tap to open Tasks"
                    accent="purple"
                  />
                </Pressable>
              ) : null}

              {canDefects ? (
                <Pressable onPress={() => navigation.navigate('Defects')} style={styles.kpiItem}>
                  <KpiCard
                    label="Active defects"
                    value={formatNumber(metrics.active_defects)}
                    change={(metrics.active_defects ?? 0) > 0 ? 'Needs QA' : 'Clear'}
                    note="Tap to open Defects"
                    accent="red"
                  />
                </Pressable>
              ) : null}

              <Pressable onPress={() => navigation.navigate('Inbox')} style={styles.kpiItem}>
                <KpiCard
                  label="Unread inbox"
                  value={formatNumber(metrics.unread_notifications)}
                  change={(metrics.unread_notifications ?? 0) > 0 ? 'New' : 'Caught up'}
                  note="@mentions & updates"
                  accent="green"
                />
              </Pressable>

              {canCalendar ? (
                <Pressable onPress={() => navigation.navigate('Calendar')} style={styles.kpiItem}>
                  <KpiCard
                    label="Today's meetings"
                    value={formatNumber(metrics.todays_meetings)}
                    change="Shared schedule"
                    note="Tap to open Calendar"
                    accent="orange"
                  />
                </Pressable>
              ) : null}

              {canCustomers ? (
                <Pressable onPress={() => navigation.navigate('Customers')} style={styles.kpiItem}>
                  <KpiCard
                    label="Active accounts"
                    value={formatNumber(metrics.active_customers ?? metrics.customers)}
                    change={
                      (metrics.at_risk_customers ?? 0) > 0
                        ? `${metrics.at_risk_customers} at risk`
                        : 'Healthy'
                    }
                    note="CRM pipeline"
                    accent="green"
                  />
                </Pressable>
              ) : null}
            </View>

            <SectionCard
              title="My focus today"
              subtitle="Due tasks, active QA defects & today's meetings"
              actionLabel={canTasks ? 'View tasks →' : undefined}
              onAction={canTasks ? () => navigation.navigate('Tasks') : undefined}
              style={{ marginTop: spacing.base }}
            >
              {focusItems.length > 0 ? (
                <View style={{ gap: 10 }}>
                  {focusItems.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => handleFocusPress(item)}
                      style={({ pressed }) => [
                        styles.focusRow,
                        pressed && { backgroundColor: colors.blueSoft },
                      ]}
                    >
                      <View
                        style={[
                          styles.kindPill,
                          item.kind === 'defect'
                            ? { backgroundColor: '#FEF2F2' }
                            : item.kind === 'event'
                              ? { backgroundColor: '#F5F3FF' }
                              : { backgroundColor: colors.blueSoft },
                        ]}
                      >
                        <Text
                          style={[
                            styles.kindText,
                            item.kind === 'defect'
                              ? { color: colors.redText }
                              : item.kind === 'event'
                                ? { color: colors.purpleText }
                                : { color: colors.electric },
                          ]}
                        >
                          {item.kind.toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.focusText} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text style={styles.focusSub} numberOfLines={1}>
                          {item.subtitle}
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <EmptyState
                  headline="All caught up"
                  body="No urgent tasks, active defects, or meetings need attention right now."
                />
              )}
            </SectionCard>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.base, paddingBottom: spacing.xxl },
  statusWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  kpiItem: { width: '48%', flexGrow: 1 },
  focusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surfaceMuted,
    padding: 12,
  },
  kindPill: {
    borderRadius: radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 5,
    minWidth: 56,
    alignItems: 'center',
  },
  kindText: { fontSize: 9, fontWeight: '900', letterSpacing: 0.5 },
  focusText: { fontSize: 13, fontWeight: '700', color: colors.ink },
  focusSub: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
});
