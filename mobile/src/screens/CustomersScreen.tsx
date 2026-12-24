import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { orbynixApi } from '@/api/endpoints';
import { API_BASE_URL } from '@/config/env';
import type { Customer } from '@/types/api';
import {
  EmptyState,
  ErrorBanner,
  PageHeading,
  ScreenHeader,
  StatusPill,
} from '@/components/Ui';
import { colors, radii, shadows, spacing, type AccentTone } from '@/theme/tokens';

const FILTERS = ['all', 'active', 'at_risk', 'inactive'] as const;

function statusTone(status: string): AccentTone {
  if (status === 'active') return 'green';
  if (status === 'at_risk') return 'orange';
  return 'slate';
}

export function CustomersScreen() {
  const [rows, setRows] = useState<Customer[]>([]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(
    API_BASE_URL ? null : 'Production API URL is not configured.',
  );

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!API_BASE_URL) return;
    try {
      setError(null);
      const payload = await orbynixApi.customers(signal);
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesStatus = filter === 'all' || row.status === filter;
      const matchesQuery =
        !q ||
        row.name.toLowerCase().includes(q) ||
        row.industry.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [rows, filter, query]);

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
              eyebrow="Relationships at a glance"
              title="Customers"
              description="Keep every customer conversation, opportunity, and next step in one calm workspace."
            />

            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Total customers</Text>
              <Text style={styles.summaryValue}>{rows.length}</Text>
              <Text style={styles.summarySub}>
                {error ? 'API unavailable' : 'Live from Supabase'}
              </Text>
            </View>

            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search customers or industries…"
              placeholderTextColor={colors.textMuted}
              style={styles.search}
            />

            <View style={styles.chips}>
              {FILTERS.map((key) => {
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
          <EmptyState
            body={error || 'No production records found.'}
          />
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.industry}>{item.industry}</Text>
              </View>
              <StatusPill
                label={item.status.replace('_', ' ')}
                tone={statusTone(item.status)}
              />
            </View>

            <View style={styles.healthWrap}>
              <View style={styles.healthLabelRow}>
                <Text style={styles.healthLabel}>Health score</Text>
                <Text style={styles.healthValue}>{item.health_score}%</Text>
              </View>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${Math.max(0, Math.min(100, item.health_score))}%`,
                      backgroundColor:
                        item.health_score >= 80
                          ? colors.greenDot
                          : item.health_score >= 65
                            ? colors.electric
                            : colors.orangeText,
                    },
                  ]}
                />
              </View>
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
  search: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.ink,
    marginBottom: spacing.md,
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
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  name: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
  },
  industry: {
    marginTop: 2,
    fontSize: 12,
    color: colors.textMuted,
  },
  healthWrap: {
    marginTop: 14,
  },
  healthLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  healthLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  healthValue: {
    fontSize: 11,
    fontWeight: '900',
    color: colors.ink,
  },
  track: {
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.slateSoft,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
});
