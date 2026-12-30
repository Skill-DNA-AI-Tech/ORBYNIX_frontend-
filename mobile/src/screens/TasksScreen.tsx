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
import {
  isValidDateYmd,
  nextTaskStatus,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '@/lib/permissions';
import type { Task, TeamMember } from '@/types/api';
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

const STATUS_FILTERS = ['all', ...TASK_STATUSES] as const;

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
  const { session, canAccess } = useAuth();
  const [rows, setRows] = useState<Task[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(Boolean(API_BASE_URL));
  const [viewMode, setViewMode] = useState<'list' | 'board'>('list');
  const [filter, setFilter] = useState<(typeof STATUS_FILTERS)[number]>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignee, setAssignee] = useState(session?.displayName ?? '');
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [priority, setPriority] = useState<(typeof TASK_PRIORITIES)[number]>('medium');
  const [error, setError] = useState<string | null>(
    API_BASE_URL ? null : 'Production API URL is not configured.',
  );

  const canCreate = canAccess('projects_tasks', 'create');
  const canEdit = canAccess('projects_tasks', 'edit');
  const canDelete = canAccess('projects_tasks', 'delete');
  const canSeeTeam = canAccess('team_members', 'view');

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!API_BASE_URL) {
      setLoading(false);
      return;
    }
    const [tasksRes, membersRes] = await Promise.allSettled([
      orbynixApi.tasks(signal),
      canSeeTeam ? orbynixApi.members(signal) : Promise.resolve(null),
    ]);
    if (signal?.aborted) return;

    if (tasksRes.status === 'fulfilled') {
      setRows(tasksRes.value.items);
      setError(null);
    } else {
      setError(
        tasksRes.reason instanceof Error
          ? tasksRes.reason.message
          : 'Production API unavailable',
      );
    }
    if (membersRes.status === 'fulfilled' && membersRes.value) {
      setMembers(membersRes.value.items);
    }
    setLoading(false);
  }, [canSeeTeam]);

  useSmartPoll(load, 10000);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const handleCreate = async () => {
    if (!title.trim()) {
      Alert.alert('Missing title', 'Enter a task title.');
      return;
    }
    if (!isValidDateYmd(dueDate)) {
      Alert.alert('Invalid due date', 'Use YYYY-MM-DD format.');
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const created = await orbynixApi.createTask({
        title: title.trim(),
        description: description.trim(),
        assignee: assignee.trim() || session?.displayName || 'Team',
        priority,
        status: 'todo',
        due_at: new Date(`${dueDate.trim()}T17:00:00Z`).toISOString(),
      });
      setRows((prev) => [...prev, created]);
      setTitle('');
      setDescription('');
      setModalOpen(false);
      setError(null);
    } catch (err) {
      Alert.alert('Unable to create task', err instanceof Error ? err.message : 'Try again');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = (row: Task) => {
    if (!canEdit) return;
    Alert.alert(`Move "${row.title}"`, 'Select new status:', [
      ...TASK_STATUSES.filter((s) => s !== row.status).map((s) => ({
        text: s.replace('_', ' ').toUpperCase(),
        onPress: () => {
          void orbynixApi
            .updateTask(row.id, { status: s })
            .then((updated) => setRows((prev) => prev.map((r) => (r.id === row.id ? updated : r))))
            .catch((err) => Alert.alert('Update failed', err instanceof Error ? err.message : 'Try again'));
        },
      })),
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleCycleStatus = async (row: Task) => {
    if (!canEdit) return;
    try {
      const updated = await orbynixApi.updateTask(row.id, { status: nextTaskStatus(row.status) });
      setRows((prev) => prev.map((r) => (r.id === row.id ? updated : r)));
    } catch (err) {
      Alert.alert('Update failed', err instanceof Error ? err.message : 'Try again');
    }
  };

  const handleDelete = (row: Task) => {
    if (!canDelete) return;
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

  const renderTaskCard = (item: Task) => (
    <View key={item.id} style={styles.card}>
      <View style={styles.badgesRow}>
        <StatusPill label={item.priority} tone={priorityTone(item.priority)} />
        <Pressable
          disabled={!canEdit}
          onPress={() => void handleCycleStatus(item)}
          onLongPress={() => handleStatusChange(item)}
          hitSlop={6}
        >
          <StatusPill
            label={`${item.status.replace('_', ' ')}${canEdit ? ' ↻' : ''}`}
            tone={statusTone(item.status)}
          />
        </Pressable>
      </View>
      <Text style={styles.title}>{item.title}</Text>
      <View style={styles.metaRow}>
        <Text style={styles.metaText}>
          {item.assignee} · Due {item.due_at ? new Date(item.due_at).toLocaleDateString() : '—'}
        </Text>
        {canDelete ? (
          <Pressable onPress={() => handleDelete(item)} hitSlop={8}>
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader />
      {viewMode === 'list' ? (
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
                eyebrow="Projects & execution"
                title="Tasks"
                description="Synced live with Web every 10 seconds. Hold status badge to jump to any column."
                action={
                  canCreate ? (
                    <PrimaryButton label="+ Add task" onPress={() => setModalOpen(true)} />
                  ) : undefined
                }
              />

              <View style={styles.summaryCard}>
                <View>
                  <Text style={styles.summaryLabel}>Open tasks</Text>
                  <Text style={styles.summaryValue}>{openCount}</Text>
                  <Text style={styles.summarySub}>{error ? 'API unavailable' : 'Live from Supabase'}</Text>
                </View>
                <View style={styles.modeSwitch}>
                  <Pressable
                    onPress={() => setViewMode('list')}
                    style={[styles.modeBtn, styles.modeBtnActive]}
                  >
                    <Text style={[styles.modeBtnText, styles.modeBtnTextActive]}>List</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setViewMode('board')}
                    style={styles.modeBtn}
                  >
                    <Text style={styles.modeBtnText}>Board</Text>
                  </Pressable>
                </View>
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
              <EmptyState body={error || 'No production records found. Tap + Add task above.'} />
            ) : null
          }
          renderItem={({ item }) => renderTaskCard(item)}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.electric]}
              tintColor={colors.electric}
            />
          }
        >
          <PageHeading
            eyebrow="Status board"
            title="Tasks Board"
            description="Swipe horizontally across workflow columns."
            action={
              canCreate ? (
                <PrimaryButton label="+ Add task" onPress={() => setModalOpen(true)} />
              ) : undefined
            }
          />
          <View style={styles.summaryCard}>
            <View>
              <Text style={styles.summaryLabel}>Open tasks</Text>
              <Text style={styles.summaryValue}>{openCount}</Text>
            </View>
            <View style={styles.modeSwitch}>
              <Pressable onPress={() => setViewMode('list')} style={styles.modeBtn}>
                <Text style={styles.modeBtnText}>List</Text>
              </Pressable>
              <Pressable onPress={() => setViewMode('board')} style={[styles.modeBtn, styles.modeBtnActive]}>
                <Text style={[styles.modeBtnText, styles.modeBtnTextActive]}>Board</Text>
              </Pressable>
            </View>
          </View>
          {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.boardRow}>
            {TASK_STATUSES.map((col) => {
              const colItems = rows.filter((r) => r.status === col);
              return (
                <View key={col} style={styles.boardCol}>
                  <View style={styles.boardColHeader}>
                    <Text style={styles.boardColTitle}>{col.replace('_', ' ')}</Text>
                    <StatusPill label={String(colItems.length)} tone={statusTone(col)} />
                  </View>
                  <View style={{ gap: 10 }}>
                    {colItems.length > 0 ? (
                      colItems.map((item) => renderTaskCard(item))
                    ) : (
                      <EmptyState body="Empty column" />
                    )}
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </ScrollView>
      )}

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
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
                value={description}
                onChangeText={setDescription}
                placeholder="Notes or acceptance criteria (optional)"
                placeholderTextColor={colors.textMuted}
                multiline
                style={[styles.modalInput, { minHeight: 64 }]}
              />
              <TextInput
                value={assignee}
                onChangeText={setAssignee}
                placeholder="Assignee name"
                placeholderTextColor={colors.textMuted}
                style={styles.modalInput}
              />
              {members.length > 0 ? (
                <View style={styles.chips}>
                  {members.slice(0, 6).map((m) => (
                    <Pressable
                      key={m.id || m.user_id}
                      onPress={() => setAssignee(m.display_name)}
                      style={[styles.chip, assignee === m.display_name && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, assignee === m.display_name && styles.chipTextActive]}>
                        {m.display_name.split(' ')[0]}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              <TextInput
                value={dueDate}
                onChangeText={setDueDate}
                placeholder="Due date (YYYY-MM-DD)"
                placeholderTextColor={colors.textMuted}
                style={styles.modalInput}
              />
              <View style={styles.chips}>
                {TASK_PRIORITIES.map((p) => {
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
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  list: { padding: spacing.base, paddingBottom: spacing.xxl, gap: 12 },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.ink,
    borderRadius: radii.xl,
    padding: spacing.lg,
    marginBottom: spacing.base,
  },
  summaryLabel: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, color: colors.textOnDarkMuted },
  summaryValue: { marginTop: 6, fontSize: 32, fontWeight: '900', color: colors.textOnDark },
  summarySub: { marginTop: 2, fontSize: 12, fontWeight: '600', color: colors.greenOnDark },
  modeSwitch: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: radii.md, padding: 3 },
  modeBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radii.sm },
  modeBtnActive: { backgroundColor: colors.electric },
  modeBtnText: { fontSize: 12, fontWeight: '800', color: colors.textOnDarkMuted },
  modeBtnTextActive: { color: colors.textOnDark },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.sm },
  chip: { borderRadius: radii.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 7 },
  chipActive: { backgroundColor: colors.blueSoft, borderColor: colors.electric },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'capitalize' },
  chipTextActive: { color: colors.electric },
  boardRow: { gap: 12, paddingBottom: spacing.lg },
  boardCol: { width: 290, gap: 10 },
  boardColHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  boardColTitle: { fontSize: 13, fontWeight: '900', color: colors.ink, textTransform: 'uppercase', letterSpacing: 0.6 },
  card: { backgroundColor: colors.surface, borderRadius: radii.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.base, ...shadows.card },
  badgesRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  title: { fontSize: 15, fontWeight: '800', color: colors.ink, lineHeight: 21 },
  metaRow: { marginTop: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaText: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  deleteText: { fontSize: 12, fontWeight: '700', color: colors.redText },
  backdrop: { flex: 1, backgroundColor: 'rgba(10, 23, 50, 0.55)', justifyContent: 'center' },
  modalScroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  modalCard: { backgroundColor: colors.surface, borderRadius: radii.xxl, padding: spacing.xl, gap: 10 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: colors.ink, marginBottom: 4 },
  modalInput: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.lg, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, color: colors.ink },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
