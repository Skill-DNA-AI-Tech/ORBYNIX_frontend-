import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { orbynixApi } from '@/api/endpoints';
import { API_BASE_URL } from '@/config/env';
import type { Task } from '@/types/api';
import {
  EmptyState,
  ErrorBanner,
  PageHeading,
  ScreenHeader,
  StatusPill,
} from '@/components/Ui';
import { colors, radii, shadows, spacing, type AccentTone } from '@/theme/tokens';

const STATUS_FILTERS = ['all', 'todo', 'in_progress', 'blocked', 'done'] as const;

function priorityTone(priority: string): AccentTone {
  if (priority === 'urgent') return 'red';
  if (priority === 'high') return 'orange';
  if (priority === 'medium') return 'blue';
  return 'slate';
}

function statusTone(status: string): AccentTone {
  if (status === 'done') return 'green';
  if (status === 'blocked') return 'red';
  if (status === 'in_progress') return 'purple';
  return 'slate';
}

export function TasksScreen() {
  const [rows, setRows] = useState<Task[]>([]);
  const [filter, setFilter] = useState<(typeof STATUS_FILTERS)[number]>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(
    API_BASE_URL ? null : 'Production API URL is not configured.',
  );

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!API_BASE_URL) return;
    try {
      setError(null);
      const payload = await orbynixApi.tasks(signal);
      if (!signal?.aborted) setRows(payload.items);
    } catch (err) {
      if (!signal?.aborted) {
        setError(err instanceof Error ? err.message : 'Production API unavailable');
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const openCount = useMemo(
    () => rows.filter((r) => r.status !== 'done').length,
    [rows],
  );

  const filtered = useMemo(() => {
    if (filter === 'all') return rows;
    return rows.filter((r) => r.status === filter);
  }, [rows, filter]);

  return (
    <View style={styles.screen}>
      <ScreenHeader />
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.electric]}
            tintColor={colors.electric}
          />
        }
        ListHeaderComponent={
          <>
            <PageHeading
              eyebrow="Make progress visible"
              title="Tasks"
              description="Prioritize work, unblock your team, and keep projects moving without the status meeting."
            />

            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Open tasks</Text>
              <Text style={styles.summaryValue}>{openCount}</Text>
              <Text style={styles.summarySub}>
                {error ? 'API unavailable' : 'Live from Supabase'}
              </Text>
            </View>

            <View style={styles.chips}>
              {STATUS_FILTERS.map((key) => {
                const active = filter === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => setFilter(key)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {key.replace('_', ' ')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {error ? (
              <ErrorBanner message={error} onRetry={() => void load()} />
            ) : null}
          </>
        }
        ListEmptyComponent={
          <EmptyState body={error || 'No production records found.'} />
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.badgesRow}>
              <StatusPill
                label={item.priority}
                tone={priorityTone(item.priority)}
              />
              <StatusPill
                label={item.status.replace('_', ' ')}
                tone={statusTone(item.status)}
              />
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaText}>{item.assignee}</Text>
              <Text style={styles.metaText}>
                Due{' '}
                {item.due_at
                  ? new Date(item.due_at).toLocaleDateString()
                  : '—'}
              </Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  list: {
    padding: spacing.base,
    paddingBottom: spacing.xxl,
    gap: 12,
  },
  summaryCard: {
    backgroundColor: colors.ink,
    borderRadius: radii.xl,
    padding: spacing.lg,
    marginBottom: spacing.base,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: colors.textOnDarkMuted,
  },
  summaryValue: {
    marginTop: 10,
    fontSize: 32,
    fontWeight: '900',
    color: colors.textOnDark,
  },
  summarySub: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '600',
    color: colors.greenOnDark,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.base,
  },
  chip: {
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipActive: {
    backgroundColor: colors.blueSoft,
    borderColor: colors.electric,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'capitalize',
  },
  chipTextActive: {
    color: colors.electric,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.base,
    ...shadows.card,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
    lineHeight: 21,
  },
  metaRow: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
});
