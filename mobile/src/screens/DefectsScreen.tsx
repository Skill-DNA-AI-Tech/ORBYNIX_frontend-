import React, { useCallback, useMemo, useState } from 'react';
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
import { useNavigation } from '@react-navigation/native';
import { orbynixApi } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthContext';
import { useSmartPoll } from '@/hooks/useSmartPoll';
import type { Defect } from '@/types/api';
import {
  EmptyState,
  ErrorBanner,
  PageHeading,
  PrimaryButton,
  ScreenHeader,
  StatusPill,
} from '@/components/Ui';
import { colors, radii, shadows, spacing, type AccentTone } from '@/theme/tokens';

const STATUS_FILTERS = ['all', 'open', 'in_progress', 'fixed', 'verified', 'reopened'] as const;
const SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;

const ROLE_ACTIONS: Record<string, string[]> = {
  owner: ['in_progress', 'fixed', 'retest', 'verified', 'closed', 'reopened'],
  company_admin: ['in_progress', 'fixed', 'retest', 'verified', 'closed', 'reopened'],
  manager: ['in_progress', 'fixed', 'retest', 'verified', 'closed', 'reopened'],
  developer: ['in_progress', 'fixed'],
  tester: ['retest', 'verified', 'reopened'],
  member: [],
};

function severityTone(severity: string): AccentTone {
  if (severity === 'critical') return 'red';
  if (severity === 'high') return 'orange';
  if (severity === 'medium') return 'blue';
  return 'slate';
}

export function DefectsScreen() {
  const navigation = useNavigation();
  const { session, canAccess } = useAuth();
  const [rows, setRows] = useState<Defect[]>([]);
  const [filter, setFilter] = useState<(typeof STATUS_FILTERS)[number]>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [repro, setRepro] = useState('');
  const [assignee, setAssignee] = useState('');
  const [severity, setSeverity] = useState<(typeof SEVERITIES)[number]>('high');

  const canCreate = canAccess('defects_qa', 'create');
  const canEdit = canAccess('defects_qa', 'edit');
  const roleActions = ROLE_ACTIONS[session?.role || 'member'] || [];

  const load = useCallback(async () => {
    try {
      const payload = await orbynixApi.defects();
      setRows(payload.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load defects');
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
      const created = await orbynixApi.createDefect({
        title: title.trim(),
        severity,
        repro_steps: repro.trim() || null,
        assignee_name: assignee.trim() || null,
        environment: 'Android APK',
      });
      setRows((prev) => [created, ...prev]);
      setTitle('');
      setRepro('');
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
      Alert.alert('Action blocked', err instanceof Error ? err.message : 'Not permitted');
    }
  };

  const filtered = useMemo(
    () => (filter === 'all' ? rows : rows.filter((r) => r.status === filter)),
    [rows, filter],
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Defects & QA" showBack onBack={() => navigation.goBack()} />
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.electric]} />}
        ListHeaderComponent={
          <>
            <PageHeading
              eyebrow="Corporate QA workflow"
              title="Defects & QA"
              description={`Role: ${(session?.role || 'member').replace('_', ' ')}`}
              action={canCreate ? <PrimaryButton label="+ Report bug" onPress={() => setModalOpen(true)} /> : undefined}
            />
            <View style={styles.chips}>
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
            </View>
            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
          </>
        }
        ListEmptyComponent={<EmptyState body={error || 'No defects reported yet.'} />}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.badgeRow}>
              <StatusPill label={item.severity} tone={severityTone(item.severity)} />
              <StatusPill label={item.status.replace('_', ' ')} tone="slate" />
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.meta}>
              By {item.reporter_name}
              {item.assignee_name ? ` · Assigned: ${item.assignee_name}` : ''}
            </Text>
            {item.repro_steps ? <Text style={styles.repro}>{item.repro_steps}</Text> : null}
            {canEdit && roleActions.length > 0 ? (
              <View style={styles.actionsRow}>
                {roleActions
                  .filter((st) => st !== item.status)
                  .map((st) => (
                    <Pressable key={st} onPress={() => void handleTransition(item, st)} style={styles.actionBtn}>
                      <Text style={styles.actionText}>→ {st.replace('_', ' ')}</Text>
                    </Pressable>
                  ))}
              </View>
            ) : null}
          </View>
        )}
      />

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Report defect</Text>
            <TextInput value={title} onChangeText={setTitle} placeholder="Bug summary" placeholderTextColor={colors.textMuted} style={styles.modalInput} />
            <TextInput value={assignee} onChangeText={setAssignee} placeholder="Assign developer" placeholderTextColor={colors.textMuted} style={styles.modalInput} />
            <TextInput value={repro} onChangeText={setRepro} placeholder="Steps to reproduce" multiline placeholderTextColor={colors.textMuted} style={[styles.modalInput, { minHeight: 70 }]} />
            <View style={styles.chips}>
              {SEVERITIES.map((s) => (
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
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  list: { padding: spacing.base, paddingBottom: spacing.xxl, gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.md },
  chip: { borderRadius: radii.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 11, paddingVertical: 6 },
  chipActive: { backgroundColor: colors.blueSoft, borderColor: colors.electric },
  chipText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary, textTransform: 'capitalize' },
  chipTextActive: { color: colors.electric },
  card: { backgroundColor: colors.surface, borderRadius: radii.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.base, ...shadows.card },
  badgeRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  title: { fontSize: 15, fontWeight: '800', color: colors.ink },
  meta: { marginTop: 4, fontSize: 12, color: colors.textMuted },
  repro: { marginTop: 8, borderRadius: radii.md, backgroundColor: colors.canvas, padding: 10, fontSize: 12, color: colors.textBody },
  actionsRow: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  actionBtn: { borderRadius: radii.sm, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: colors.surfaceMuted },
  actionText: { fontSize: 11, fontWeight: '700', color: colors.ink, textTransform: 'capitalize' },
  backdrop: { flex: 1, backgroundColor: 'rgba(10, 23, 50, 0.55)', justifyContent: 'center', padding: spacing.lg },
  modalCard: { backgroundColor: colors.surface, borderRadius: radii.xxl, padding: spacing.xl, gap: 10 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: colors.ink, marginBottom: 4 },
  modalInput: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.lg, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: colors.ink },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
