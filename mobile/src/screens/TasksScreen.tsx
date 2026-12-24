import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { orbynixApi } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthContext';
import { useSmartPoll } from '@/hooks/useSmartPoll';
import { API_BASE_URL } from '@/config/env';
import type { Task } from '@/types/api';
import {
  EmptyState,
  ErrorBanner,
  PageHeading,
  PrimaryButton,
  ScreenHeader,
  StatusPill,
} from '@/components/Ui';
import { colors, radii, shadows, spacing, type AccentTone } from '@/theme/tokens';

const STATUS_FILTERS = ['all', 'todo', 'in_progress', 'blocked', 'done'] as const;
const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;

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

function nextStatus(status: string): string {
  if (status === 'todo') return 'in_progress';
  if (status === 'in_progress') return 'done';
  if (status === 'blocked') return 'in_progress';
  return 'todo';
}

export function TasksScreen() {
  const { session } = useAuth();
  const [rows, setRows] = useState<Task[]>([]);
  const [filter, setFilter] = useState<(typeof STATUS_FILTERS)[number]>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [assignee, setAssignee] = useState(session?.displayName ?? '');
  const [priority, setPriority] = useState<(typeof PRIORITIES)[number]>('medium');
  const [error, setError] = useState<string | null>(
    API_BASE_URL ? null : 'Production API URL is not configured.',
  );

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!API_BASE_URL) return;
    try {
      const payload = await orbynixApi.tasks(signal);
      if (!signal?.aborted) {
        setRows(payload.items);
        setError(null);
      }
    } catch (err) {
      if (!signal?.aborted) {
        setError(err instanceof Error ? err.message : 'Production API unavailable');
      }
    }
  }, []);

  useSmartPoll(load, 10000);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const handleCreate = async () => {
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      const dueAt = new Date(Date.now() + 86400000).toISOString();
      const created = await orbynixApi.createTask({
        title: title.trim(),
        assignee: assignee.trim() || session?.displayName || 'Team',
        priority,
        status: 'todo',
        due_at: dueAt,
      });
      setRows((prev) => [...prev, created]);
      setTitle('');
      setModalOpen(false);
      setError(null);
    } catch (err) {
      Alert.alert('Unable to create task', err instanceof Error ? err.message : 'Try again');
    } finally {
      setSaving(false);
    }
  };

  const handleCycleStatus = async (row: Task) => {
    try {
      const updated = await orbynixApi.updateTask(row.id, { status: nextStatus(row.status) });
      setRows((prev) => prev.map((r) => (r.id === row.id ? updated : r)));
    } catch (err) {
      Alert.alert('Update failed', err instanceof Error ? err.message : 'Try again');
    }
  };

  const handleDelete = (row: Task) => {
    Alert.alert('Delete task?', `Remove "${row.title}" for your whole team?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void orbynixApi
            .deleteTask(row.id)
            .then(() => setRows((prev) => prev.filter((r) => r.id !== row.id)))
            .catch((err) => Alert.alert('Delete failed', err instanceof Error ? err.message : 'Try again'));
        },
      },
    ]);
  };

  const openCount = useMemo(() => rows.filter((r) => r.status !== 'done').length, [rows]);
  const filtered = useMemo(
    () => (filter === 'all' ? rows : rows.filter((r) => r.status === filter)),
    [rows, filter],
  );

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
              description="Synced live with the website every 10 seconds."
              action={<PrimaryButton label="+ Add task" onPress={() => setModalOpen(true)} />}
            />

            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Open tasks</Text>
              <Text style={styles.summaryValue}>{openCount}</Text>
              <Text style={styles.summarySub}>{error ? 'API unavailable' : 'Live from Supabase'}</Text>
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

            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
          </>
        }
        ListEmptyComponent={
          <EmptyState body={error || 'No production records found. Tap + Add task above.'} />
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.badgesRow}>
              <StatusPill label={item.priority} tone={priorityTone(item.priority)} />
              <Pressable onPress={() => void handleCycleStatus(item)} hitSlop={6}>
                <StatusPill label={`${item.status.replace('_', ' ')} ↻`} tone={statusTone(item.status)} />
              </Pressable>
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaText}>
                {item.assignee} · Due {item.due_at ? new Date(item.due_at).toLocaleDateString() : '—'}
              </Text>
              <Pressable onPress={() => handleDelete(item)} hitSlop={8}>
                <Text style={styles.deleteText}>Delete</Text>
              </Pressable>
            </View>
          </View>
        )}
      />

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>New task</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="What needs to get done?"
              placeholderTextColor={colors.textMuted}
              style={styles.modalInput}
            />
            <TextInput
              value={assignee}
              onChangeText={setAssignee}
              placeholder="Assignee name"
              placeholderTextColor={colors.textMuted}
              style={styles.modalInput}
            />
            <View style={styles.chips}>
              {PRIORITIES.map((p) => {
                const active = priority === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => setPriority(p)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{p}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.modalBtns}>
              <PrimaryButton label="Cancel" tone="outline" onPress={() => setModalOpen(false)} style={{ flex: 1 }} />
              <PrimaryButton label="Create" loading={saving} onPress={() => void handleCreate()} style={{ flex: 1 }} />
            </View>
          </View>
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.sm },
  chip: { borderRadius: radii.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 7 },
  chipActive: { backgroundColor: colors.blueSoft, borderColor: colors.electric },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'capitalize' },
  chipTextActive: { color: colors.electric },
  card: { backgroundColor: colors.surface, borderRadius: radii.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.base, ...shadows.card },
  badgesRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  title: { fontSize: 15, fontWeight: '800', color: colors.ink, lineHeight: 21 },
  metaRow: { marginTop: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaText: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  deleteText: { fontSize: 12, fontWeight: '700', color: colors.redText },
  backdrop: { flex: 1, backgroundColor: 'rgba(10, 23, 50, 0.55)', justifyContent: 'center', padding: spacing.lg },
  modalCard: { backgroundColor: colors.surface, borderRadius: radii.xxl, padding: spacing.xl, gap: 12 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: colors.ink, marginBottom: 4 },
  modalInput: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.lg, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, color: colors.ink },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
