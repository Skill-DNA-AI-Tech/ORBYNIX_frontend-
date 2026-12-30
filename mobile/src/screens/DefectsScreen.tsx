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
import { useNavigation } from '@react-navigation/native';
import { orbynixApi } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthContext';
import { useSmartPoll } from '@/hooks/useSmartPoll';
import {
  DEFECT_SEVERITIES,
  DEFECT_STATUSES,
  getAllowedDefectTransitions,
} from '@/lib/permissions';
import type { Defect, TeamMember } from '@/types/api';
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

const STATUS_FILTERS = ['all', ...DEFECT_STATUSES] as const;

function severityTone(severity: string): AccentTone {
  if (severity === 'critical') return 'red';
  if (severity === 'high') return 'orange';
  if (severity === 'medium') return 'blue';
  return 'slate';
}

function statusTone(status: string): AccentTone {
  if (status === 'verified' || status === 'closed') return 'green';
  if (status === 'reopened') return 'red';
  if (status === 'fixed' || status === 'retest') return 'purple';
  if (status === 'in_progress') return 'blue';
  return 'slate';
}

export function DefectsScreen() {
  const navigation = useNavigation();
  const { session, canAccess } = useAuth();
  const [rows, setRows] = useState<Defect[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<(typeof STATUS_FILTERS)[number]>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [repro, setRepro] = useState('');
  const [expected, setExpected] = useState('');
  const [actual, setActual] = useState('');
  const [environment, setEnvironment] = useState('Android APK');
  const [assignee, setAssignee] = useState('');
  const [severity, setSeverity] = useState<(typeof DEFECT_SEVERITIES)[number]>('high');

  const canCreate = canAccess('defects_qa', 'create');
  const canEdit = canAccess('defects_qa', 'edit');
  const canDelete = canAccess('defects_qa', 'delete');
  const canSeeTeam = canAccess('team_members', 'view');

  const load = useCallback(async () => {
    const [defectsRes, membersRes] = await Promise.allSettled([
      orbynixApi.defects(),
      canSeeTeam ? orbynixApi.members() : Promise.resolve(null),
    ]);

    if (defectsRes.status === 'fulfilled') {
      setRows(defectsRes.value.items);
      setError(null);
    } else {
      setError(
        defectsRes.reason instanceof Error
          ? defectsRes.reason.message
          : 'Unable to load defects',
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
      Alert.alert('Missing summary', 'Enter a defect title.');
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const created = await orbynixApi.createDefect({
        title: title.trim(),
        description: description.trim(),
        severity,
        repro_steps: repro.trim() || null,
        expected_behavior: expected.trim() || null,
        actual_behavior: actual.trim() || null,
        assignee_name: assignee.trim() || null,
        environment: environment.trim() || 'Android APK',
      });
      setRows((prev) => [created, ...prev]);
      setTitle('');
      setDescription('');
      setRepro('');
      setExpected('');
      setActual('');
      setAssignee('');
      setModalOpen(false);
    } catch (err) {
      Alert.alert('Unable to report defect', err instanceof Error ? err.message : 'Try again');
    } finally {
      setSaving(false);
    }
  };

  const handleTransition = async (defect: Defect, targetStatus: string) => {
    try {
      const updated = await orbynixApi.updateDefect(defect.id, { status: targetStatus });
      setRows((prev) => prev.map((d) => (d.id === defect.id ? updated : d)));
    } catch (err) {
      Alert.alert('Transition blocked', err instanceof Error ? err.message : 'Not permitted');
    }
  };

  const handleDelete = (defect: Defect) => {
    if (!canDelete) return;
    Alert.alert('Delete defect?', `Remove "${defect.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void orbynixApi
            .deleteDefect(defect.id)
            .then(() => setRows((prev) => prev.filter((d) => d.id !== defect.id)))
            .catch((err) => Alert.alert('Delete failed', err instanceof Error ? err.message : 'Try again'));
        },
      },
    ]);
  };

  const filtered = useMemo(
    () => (filter === 'all' ? rows : rows.filter((r) => r.status === filter)),
    [rows, filter],
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Defects & QA" showBack onBack={() => navigation.goBack()} />
      <FlatList
        data={loading ? [] : filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.electric]} />}
        ListHeaderComponent={
          <>
            <PageHeading
              eyebrow="Corporate QA workflow"
              title="Defects & QA"
              description={`Role: ${(session?.role || 'member').replace(/_/g, ' ')} · Transitions match backend RBAC rules 1:1.`}
              action={canCreate ? <PrimaryButton label="+ Report bug" onPress={() => setModalOpen(true)} /> : undefined}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
              {STATUS_FILTERS.map((key) => (
                <Pressable
                  key={key}
                  onPress={() => setFilter(key)}
                  style={[styles.chip, filter === key && styles.chipActive]}
                >
                  <Text style={[styles.chipText, filter === key && styles.chipTextActive]}>
                    {key.replace('_', ' ')}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
            {loading ? (
              <View style={{ gap: 12 }}>
                <SkeletonCard lines={3} />
                <SkeletonCard lines={3} />
              </View>
            ) : null}
          </>
        }
        ListEmptyComponent={!loading ? <EmptyState body={error || 'No defects reported yet.'} /> : null}
        renderItem={({ item }) => {
          const allowedTransitions = canEdit
            ? getAllowedDefectTransitions(session?.role, item.status)
            : [];
          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.badgeRow}>
                  <StatusPill label={item.severity} tone={severityTone(item.severity)} />
                  <StatusPill label={item.status.replace('_', ' ')} tone={statusTone(item.status)} />
                </View>
                {canDelete ? (
                  <Pressable onPress={() => handleDelete(item)} hitSlop={8}>
                    <Text style={styles.deleteText}>Delete</Text>
                  </Pressable>
                ) : null}
              </View>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.meta}>
                By {item.reporter_name}
                {item.assignee_name ? ` · Assigned: ${item.assignee_name}` : ''}
                {item.environment ? ` · ${item.environment}` : ''}
              </Text>
              {item.description ? <Text style={styles.desc}>{item.description}</Text> : null}
              {item.repro_steps ? <Text style={styles.repro}>{item.repro_steps}</Text> : null}
              {allowedTransitions.length > 0 ? (
                <View style={styles.actionsRow}>
                  {allowedTransitions.map((st) => (
                    <Pressable key={st} onPress={() => void handleTransition(item, st)} style={styles.actionBtn}>
                      <Text style={styles.actionText}>→ {st.replace('_', ' ')}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          );
        }}
      />

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Report defect</Text>
              <TextInput value={title} onChangeText={setTitle} placeholder="Bug summary" placeholderTextColor={colors.textMuted} style={styles.modalInput} />
              <TextInput value={description} onChangeText={setDescription} placeholder="Details / context (optional)" multiline placeholderTextColor={colors.textMuted} style={[styles.modalInput, { minHeight: 56 }]} />
              <TextInput value={assignee} onChangeText={setAssignee} placeholder="Assign developer" placeholderTextColor={colors.textMuted} style={styles.modalInput} />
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
              <TextInput value={repro} onChangeText={setRepro} placeholder="Steps to reproduce" multiline placeholderTextColor={colors.textMuted} style={[styles.modalInput, { minHeight: 64 }]} />
              <TextInput value={expected} onChangeText={setExpected} placeholder="Expected behavior (optional)" placeholderTextColor={colors.textMuted} style={styles.modalInput} />
              <TextInput value={actual} onChangeText={setActual} placeholder="Actual behavior (optional)" placeholderTextColor={colors.textMuted} style={styles.modalInput} />
              <TextInput value={environment} onChangeText={setEnvironment} placeholder="Environment (e.g. Android APK)" placeholderTextColor={colors.textMuted} style={styles.modalInput} />
              <View style={styles.chips}>
                {DEFECT_SEVERITIES.map((s) => (
                  <Pressable key={s} onPress={() => setSeverity(s)} style={[styles.chip, severity === s && styles.chipActive]}>
                    <Text style={[styles.chipText, severity === s && styles.chipTextActive]}>{s}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.modalBtns}>
                <PrimaryButton label="Cancel" tone="outline" onPress={() => setModalOpen(false)} style={{ flex: 1 }} />
                <PrimaryButton label="Submit" loading={saving} onPress={() => void handleCreate()} style={{ flex: 1 }} />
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
  chipsScroll: { flexDirection: 'row', gap: 8, paddingBottom: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: radii.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 11, paddingVertical: 6 },
  chipActive: { backgroundColor: colors.blueSoft, borderColor: colors.electric },
  chipText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary, textTransform: 'capitalize' },
  chipTextActive: { color: colors.electric },
  card: { backgroundColor: colors.surface, borderRadius: radii.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.base, ...shadows.card },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  badgeRow: { flexDirection: 'row', gap: 8 },
  deleteText: { fontSize: 12, fontWeight: '700', color: colors.redText },
  title: { fontSize: 15, fontWeight: '800', color: colors.ink },
  meta: { marginTop: 4, fontSize: 12, color: colors.textMuted },
  desc: { marginTop: 6, fontSize: 13, lineHeight: 19, color: colors.textBody },
  repro: { marginTop: 8, borderRadius: radii.md, backgroundColor: colors.canvas, padding: 10, fontSize: 12, color: colors.textBody },
  actionsRow: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  actionBtn: { borderRadius: radii.sm, borderWidth: 1, borderColor: colors.blueBorder, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.blueSoft },
  actionText: { fontSize: 11, fontWeight: '800', color: colors.electric, textTransform: 'capitalize' },
  backdrop: { flex: 1, backgroundColor: 'rgba(10, 23, 50, 0.55)', justifyContent: 'center' },
  modalScroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  modalCard: { backgroundColor: colors.surface, borderRadius: radii.xxl, padding: spacing.xl, gap: 10 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: colors.ink, marginBottom: 4 },
  modalInput: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.lg, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: colors.ink },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
