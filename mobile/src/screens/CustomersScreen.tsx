import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { orbynixApi } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthContext';
import { useSmartPoll } from '@/hooks/useSmartPoll';
import { API_BASE_URL } from '@/config/env';
import { CUSTOMER_STATUSES, isValidDateYmd, nextCustomerStatus } from '@/lib/permissions';
import type { Customer } from '@/types/api';
import {
  EmptyState,
  ErrorBanner,
  PageHeading,
  PrimaryButton,
  ScreenHeader,
  SkeletonCard,
  StatusPill,
} from '@/components/Ui';
import { colors, radii, shadows, spacing, type AccentTone } from '@/theme/tokens';

const FILTERS = ['all', ...CUSTOMER_STATUSES] as const;

function statusTone(status: string): AccentTone {
  if (status === 'active') return 'green';
  if (status === 'at_risk') return 'orange';
  if (status === 'churned') return 'red';
  if (status === 'qualified') return 'blue';
  if (status === 'lead') return 'purple';
  return 'slate';
}

export function CustomersScreen() {
  const { canAccess } = useAuth();
  const [rows, setRows] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(Boolean(API_BASE_URL));
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('Technology');
  const [status, setStatus] = useState<(typeof CUSTOMER_STATUSES)[number]>('active');
  const [health, setHealth] = useState('85');
  const [annualValue, setAnnualValue] = useState('');
  const [followUp, setFollowUp] = useState('');
  const [error, setError] = useState<string | null>(
    API_BASE_URL ? null : 'Production API URL is not configured.',
  );

  const canCreate = canAccess('customers_crm', 'create');
  const canEdit = canAccess('customers_crm', 'edit');
  const canDelete = canAccess('customers_crm', 'delete');

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!API_BASE_URL) {
      setLoading(false);
      return;
    }
    try {
      const payload = await orbynixApi.customers(signal);
      if (!signal?.aborted) {
        setRows(payload.items);
        setError(null);
      }
    } catch (err) {
      if (!signal?.aborted) {
        setError(err instanceof Error ? err.message : 'Production API unavailable');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useSmartPoll(load, 10000);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('Missing name', 'Enter a customer or company name.');
      return;
    }
    if (followUp.trim() && !isValidDateYmd(followUp)) {
      Alert.alert('Invalid follow-up date', 'Use YYYY-MM-DD format.');
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const created = await orbynixApi.createCustomer({
        name: name.trim(),
        industry: industry.trim() || 'General',
        status,
        health_score: Math.max(0, Math.min(100, Number(health) || 80)),
        annual_value: Math.max(0, Number(annualValue) || 0),
        next_follow_up_at: followUp.trim()
          ? new Date(`${followUp.trim()}T10:00:00Z`).toISOString()
          : null,
      });
      setRows((prev) => [created, ...prev]);
      setName('');
      setAnnualValue('');
      setFollowUp('');
      setModalOpen(false);
      setError(null);
    } catch (err) {
      Alert.alert('Unable to add customer', err instanceof Error ? err.message : 'Try again');
    } finally {
      setSaving(false);
    }
  };

  const handleCycleStatus = async (row: Customer) => {
    if (!canEdit) return;
    try {
      const updated = await orbynixApi.updateCustomer(row.id, { status: nextCustomerStatus(row.status) });
      setRows((prev) => prev.map((r) => (r.id === row.id ? updated : r)));
    } catch (err) {
      Alert.alert('Update failed', err instanceof Error ? err.message : 'Try again');
    }
  };

  const handlePickStatus = (row: Customer) => {
    if (!canEdit) return;
    Alert.alert(`Stage for ${row.name}`, 'Select pipeline status:', [
      ...CUSTOMER_STATUSES.filter((s) => s !== row.status).map((s) => ({
        text: s.replace('_', ' ').toUpperCase(),
        onPress: () => {
          void orbynixApi
            .updateCustomer(row.id, { status: s })
            .then((updated) => setRows((prev) => prev.map((r) => (r.id === row.id ? updated : r))))
            .catch((err) => Alert.alert('Update failed', err instanceof Error ? err.message : 'Try again'));
        },
      })),
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleDelete = (row: Customer) => {
    if (!canDelete) return;
    Alert.alert('Delete customer?', `Remove ${row.name} for your whole team?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void orbynixApi
            .deleteCustomer(row.id)
            .then(() => setRows((prev) => prev.filter((r) => r.id !== row.id)))
            .catch((err) => Alert.alert('Delete failed', err instanceof Error ? err.message : 'Try again'));
        },
      },
    ]);
  };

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
        data={loading ? [] : filtered}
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
              description="Synced live with Web CRM. Hold status badge to pick any pipeline stage."
              action={
                canCreate ? (
                  <PrimaryButton label="+ Add customer" onPress={() => setModalOpen(true)} />
                ) : undefined
              }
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

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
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
            </ScrollView>

            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
            {loading ? (
              <View style={{ gap: 12 }}>
                <SkeletonCard lines={2} />
                <SkeletonCard lines={2} />
              </View>
            ) : null}
          </>
        }
        ListEmptyComponent={
          !loading ? (
            <EmptyState body={error || 'No production records found. Tap + Add customer above.'} />
          ) : null
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.industry}>{item.industry}</Text>
              </View>
              <Pressable
                disabled={!canEdit}
                onPress={() => void handleCycleStatus(item)}
                onLongPress={() => handlePickStatus(item)}
                hitSlop={6}
              >
                <StatusPill
                  label={`${item.status.replace('_', ' ')}${canEdit ? ' ↻' : ''}`}
                  tone={statusTone(item.status)}
                />
              </Pressable>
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

            <View style={styles.cardActions}>
              <Text style={styles.hintText}>
                {canEdit ? 'Tap status badge to advance stage' : 'Read-only access'}
              </Text>
              {canDelete ? (
                <Pressable onPress={() => handleDelete(item)} hitSlop={8}>
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        )}
      />

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>New customer</Text>
              <TextInput value={name} onChangeText={setName} placeholder="Company or customer name" placeholderTextColor={colors.textMuted} style={styles.modalInput} />
              <TextInput value={industry} onChangeText={setIndustry} placeholder="Industry" placeholderTextColor={colors.textMuted} style={styles.modalInput} />
              <View style={styles.chips}>
                {CUSTOMER_STATUSES.map((s) => (
                  <Pressable key={s} onPress={() => setStatus(s)} style={[styles.chip, status === s && styles.chipActive]}>
                    <Text style={[styles.chipText, status === s && styles.chipTextActive]}>{s.replace('_', ' ')}</Text>
                  </Pressable>
                ))}
              </View>
              <TextInput value={health} onChangeText={setHealth} keyboardType="number-pad" placeholder="Health score (0-100)" placeholderTextColor={colors.textMuted} style={styles.modalInput} />
              <TextInput value={annualValue} onChangeText={setAnnualValue} keyboardType="numeric" placeholder="Annual value (optional)" placeholderTextColor={colors.textMuted} style={styles.modalInput} />
              <TextInput value={followUp} onChangeText={setFollowUp} placeholder="Next follow-up (YYYY-MM-DD, optional)" placeholderTextColor={colors.textMuted} style={styles.modalInput} />
              <View style={styles.modalBtns}>
                <PrimaryButton label="Cancel" tone="outline" onPress={() => setModalOpen(false)} style={{ flex: 1 }} />
                <PrimaryButton label="Save" loading={saving} onPress={() => void handleCreate()} style={{ flex: 1 }} />
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  list: { padding: spacing.base, paddingBottom: spacing.xxl, gap: 12 },
  summaryCard: { backgroundColor: colors.ink, borderRadius: radii.xl, padding: spacing.lg, marginBottom: spacing.base },
  summaryLabel: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, color: colors.textOnDarkMuted },
  summaryValue: { marginTop: 10, fontSize: 32, fontWeight: '900', color: colors.textOnDark },
  summarySub: { marginTop: 4, fontSize: 12, fontWeight: '600', color: colors.greenOnDark },
  search: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radii.lg, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, color: colors.ink, marginBottom: spacing.md },
  chipsScroll: { flexDirection: 'row', gap: 8, paddingBottom: spacing.base },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: radii.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 7 },
  chipActive: { backgroundColor: colors.blueSoft, borderColor: colors.electric },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'capitalize' },
  chipTextActive: { color: colors.electric },
  card: { backgroundColor: colors.surface, borderRadius: radii.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.base, ...shadows.card },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  name: { fontSize: 16, fontWeight: '800', color: colors.ink },
  industry: { marginTop: 2, fontSize: 12, color: colors.textMuted },
  healthWrap: { marginTop: 14 },
  healthLabelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  healthLabel: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  healthValue: { fontSize: 11, fontWeight: '900', color: colors.ink },
  track: { height: 7, borderRadius: 4, backgroundColor: colors.slateSoft, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  cardActions: { marginTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hintText: { fontSize: 11, color: colors.textFaint },
  deleteText: { fontSize: 12, fontWeight: '700', color: colors.redText },
  backdrop: { flex: 1, backgroundColor: 'rgba(10, 23, 50, 0.55)', justifyContent: 'center' },
  modalScroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  modalCard: { backgroundColor: colors.surface, borderRadius: radii.xxl, padding: spacing.xl, gap: 10 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: colors.ink, marginBottom: 4 },
  modalInput: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.lg, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, color: colors.ink },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
