import React, { useCallback, useEffect, useState } from 'react';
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
import { API_BASE_URL } from '@/config/env';
import type { Customer, OverviewResponse, Task } from '@/types/api';
import type { MainTabParamList, RootStackParamList } from '@/types/navigation';
import {
  ApiStatusBadge,
  InfoBanner,
  KpiCard,
  PageHeading,
  PrimaryButton,
  ScreenHeader,
  SectionCard,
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
  overview: OverviewResponse | null;
  customers: Customer[] | null;
  tasks: Task[] | null;
}

function formatNumber(value: number | null): string {
  return value === null ? '—' : Math.round(value).toLocaleString('en-US');
}

function formatMoney(value: number | null): string {
  return value === null ? '—' : `$${Math.round(value).toLocaleString('en-US')}`;
}

export function OverviewScreen() {
  const navigation = useNavigation<Nav>();
  const [refreshing, setRefreshing] = useState(false);
  const [state, setState] = useState<OverviewState>({
    loading: Boolean(API_BASE_URL),
    live: false,
    error: API_BASE_URL ? null : 'Production API URL is not configured.',
    overview: null,
    customers: null,
    tasks: null,
  });

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!API_BASE_URL) {
      setState({
        loading: false,
        live: false,
        error: 'Production API URL is not configured.',
        overview: null,
        customers: null,
        tasks: null,
      });
      return;
    }

    const results = await Promise.allSettled([
      orbynixApi.health(signal),
      orbynixApi.overview(signal),
      orbynixApi.customers(signal),
      orbynixApi.tasks(signal),
    ]);

    if (signal?.aborted) return;

    const [healthRes, overviewRes, customersRes, tasksRes] = results;
    const failures = results.filter(
      (r): r is PromiseRejectedResult => r.status === 'rejected',
    );

    setState({
      loading: false,
      live: healthRes.status === 'fulfilled',
      error: failures.length
        ? `Live API unavailable for ${failures.length} endpoint${failures.length === 1 ? '' : 's'}.`
        : null,
      overview: overviewRes.status === 'fulfilled' ? overviewRes.value : null,
      customers: customersRes.status === 'fulfilled' ? customersRes.value.items : null,
      tasks: tasksRes.status === 'fulfilled' ? tasksRes.value.items : null,
    });
  }, []);

  const { session, refreshProfile } = useAuth();
  const refreshAll = useCallback(async () => {
    await Promise.allSettled([load(), refreshProfile()]);
  }, [load, refreshProfile]);

  useSmartPoll(refreshAll, 15000);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const metrics = state.overview?.metrics ?? {};
  const activeCustomers =
    typeof metrics.active_customers === 'number'
      ? metrics.active_customers
      : state.customers
        ? state.customers.filter((c) => c.status === 'active').length
        : null;
  const openTasks =
    typeof metrics.open_tasks === 'number'
      ? metrics.open_tasks
      : state.tasks
        ? state.tasks.filter((t) => t.status !== 'done').length
        : null;
  const totalCustomers =
    typeof metrics.customers === 'number'
      ? metrics.customers
      : state.customers
        ? state.customers.length
        : null;
  const atRisk =
    typeof metrics.at_risk_customers === 'number'
      ? metrics.at_risk_customers
      : state.customers
        ? state.customers.filter((c) => c.status === 'at_risk').length
        : null;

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
          eyebrow={`${session?.companyName || 'Production workspace'} · ${session?.isSuperAdmin ? 'SUPER ADMIN' : (session?.role || 'member').replace('_', ' ').toUpperCase()}`}
          title="ORBYNIX operations"
          description="Live workspace metrics synced automatically with the website."
          action={
            <PrimaryButton
              label="Open AI assistant  ✦"
              tone="ink"
              onPress={() =>
                navigation.navigate('ModulePlaceholder', { section: 'AI Assistant' })
              }
            />
          }
        />

        <ApiStatusBadge
          loading={state.loading}
          live={state.live}
          error={state.error}
        />

        <View style={styles.kpiGrid}>
          <KpiCard
            style={styles.kpiItem}
            label="Total customers"
            value={formatNumber(totalCustomers)}
            change={totalCustomers === null ? 'Offline' : 'Live'}
            note="Shared across web & Android"
          />
          <KpiCard
            style={styles.kpiItem}
            label="Active accounts"
            value={formatNumber(activeCustomers)}
            change={activeCustomers === null ? 'Offline' : 'Healthy'}
            note="From /api/v1/overview"
            accent="green"
          />
          <KpiCard
            style={styles.kpiItem}
            label="Open tasks"
            value={formatNumber(openTasks)}
            change={openTasks === null ? 'Offline' : 'Actionable'}
            note="Auto-syncs every 15s"
            accent="purple"
          />
          <KpiCard
            style={styles.kpiItem}
            label="At-risk"
            value={formatNumber(atRisk)}
            change={
              atRisk !== null && atRisk > 0
                ? 'Needs review'
                : atRisk === 0
                  ? 'Clear'
                  : 'Offline'
            }
            note="Flagged in Supabase"
            accent="orange"
          />
        </View>

        {state.overview?.focus && state.overview.focus.length > 0 ? (
          <SectionCard
            title="Priority focus"
            subtitle="Top open items from /api/v1/overview"
            actionLabel="View tasks →"
            onAction={() => navigation.navigate('Tasks')}
            style={{ marginTop: spacing.base }}
          >
            <View style={{ gap: 10 }}>
              {state.overview.focus.map((item, idx) => (
                <View key={`${item}-${idx}`} style={styles.focusRow}>
                  <View style={styles.focusIndex}>
                    <Text style={styles.focusIndexText}>{idx + 1}</Text>
                  </View>
                  <Text style={styles.focusText}>{item}</Text>
                </View>
              ))}
            </View>
          </SectionCard>
        ) : null}

        <SectionCard
          title="Customers"
          subtitle="Tenant-scoped production records"
          actionLabel="View customers →"
          onAction={() => navigation.navigate('Customers')}
          style={{ marginTop: spacing.base }}
        >
          <Pressable
            onPress={() => navigation.navigate('Customers')}
            style={styles.dashedCard}
          >
            <Text style={styles.dashedText}>
              {state.customers
                ? `${state.customers.length} live accounts loaded from Supabase. Tap to inspect.`
                : 'Open Customers to review live accounts loaded from Supabase.'}
            </Text>
          </Pressable>
        </SectionCard>

        <SectionCard
          title="Tasks"
          subtitle="Current operational work"
          actionLabel="View tasks →"
          onAction={() => navigation.navigate('Tasks')}
          style={{ marginTop: spacing.base }}
        >
          <Pressable
            onPress={() => navigation.navigate('Tasks')}
            style={styles.dashedCard}
          >
            <Text style={styles.dashedText}>
              {state.tasks
                ? `${state.tasks.length} work items loaded from Supabase. Tap to review.`
                : 'Open Tasks to review live work items and ownership.'}
            </Text>
          </Pressable>
        </SectionCard>

        <View style={{ marginTop: spacing.base }}>
          <InfoBanner text="Only backend responses are shown as workspace data. If Supabase or the API is unavailable, ORBYNIX reports that state instead of substituting sample records." />
        </View>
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
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  kpiItem: {
    width: '48%',
    flexGrow: 1,
  },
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
  focusIndex: {
    width: 28,
    height: 28,
    borderRadius: radii.sm,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusIndexText: {
    fontSize: 12,
    fontWeight: '900',
    color: colors.electric,
  },
  focusText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
  },
  dashedCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    padding: spacing.base,
  },
  dashedText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
  },
});
