import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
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
import { API_BASE_URL } from '@/config/env';
import { isValidDateYmd, isValidTimeHm } from '@/lib/permissions';
import type { CalendarEvent, Task } from '@/types/api';
import {
  EmptyState,
  ErrorBanner,
  PageHeading,
  PrimaryButton,
  ScreenHeader,
  SectionCard,
  SkeletonCard,
  StatusPill,
} from '@/components/Ui';
import { colors, radii, spacing } from '@/theme/tokens';

type LayerFilter = 'all' | 'events' | 'tasks';

type CalendarItem = {
  id: string;
  kind: 'event' | 'task';
  title: string;
  at: string;
  subtitle: string;
  rawEvent?: CalendarEvent;
};

export function CalendarScreen() {
  const navigation = useNavigation();
  const { canAccess } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(Boolean(API_BASE_URL));
  const [layer, setLayer] = useState<LayerFilter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [error, setError] = useState<string | null>(
    API_BASE_URL ? null : 'Production API URL is not configured.',
  );

  const canCreate = canAccess('calendar', 'create');
  const canDelete = canAccess('calendar', 'delete');
  const canTasks = canAccess('projects_tasks', 'view');

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!API_BASE_URL) {
      setLoading(false);
      return;
    }
    const [eventsRes, tasksRes] = await Promise.allSettled([
      orbynixApi.calendarEvents(signal),
      canTasks ? orbynixApi.tasks(signal) : Promise.resolve(null),
    ]);
    if (signal?.aborted) return;

    if (eventsRes.status === 'fulfilled') {
      setEvents(eventsRes.value.items);
      setError(null);
    } else {
      setError(
        eventsRes.reason instanceof Error
          ? eventsRes.reason.message
          : 'Calendar API unavailable.',
      );
    }
    if (tasksRes.status === 'fulfilled' && tasksRes.value) {
      setTasks(tasksRes.value.items);
    }
    setLoading(false);
  }, [canTasks]);

  useSmartPoll(load, 15000);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const handleCreate = async () => {
    if (!title.trim()) {
      Alert.alert('Missing title', 'Enter an event title.');
      return;
    }
    if (!isValidDateYmd(date)) {
      Alert.alert('Invalid date', 'Use YYYY-MM-DD format.');
      return;
    }
    if (!isValidTimeHm(time)) {
      Alert.alert('Invalid time', 'Use 24-hour HH:MM format (e.g. 14:30).');
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const start = new Date(`${date.trim()}T${time.trim()}:00`);
      const end = new Date(start.getTime() + 30 * 60 * 1000);
      const created = await orbynixApi.createCalendarEvent({
        title: title.trim(),
        starts_at: start.toISOString(),
        ends_at: end.toISOString(),
        location: location.trim() || null,
        provider: 'internal',
      });
      setEvents((prev) =>
        [...prev, created].sort((a, b) => a.starts_at.localeCompare(b.starts_at)),
      );
      setTitle('');
      setLocation('');
      setModalOpen(false);
    } catch (err) {
      Alert.alert('Unable to add event', err instanceof Error ? err.message : 'Try again');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (event: CalendarEvent) => {
    if (!canDelete) return;
    Alert.alert('Delete event?', `Remove "${event.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void orbynixApi
            .deleteCalendarEvent(event.id)
            .then(() => setEvents((prev) => prev.filter((e) => e.id !== event.id)))
            .catch((err) => Alert.alert('Delete failed', err instanceof Error ? err.message : 'Try again'));
        },
      },
    ]);
  };

  const items = useMemo<CalendarItem[]>(() => {
    const out: CalendarItem[] = [];
    if (layer === 'all' || layer === 'events') {
      for (const e of events) {
        out.push({
          id: `event-${e.id}`,
          kind: 'event',
          title: e.title,
          at: e.starts_at,
          subtitle: `${new Date(e.starts_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · ${e.location || e.provider}`,
          rawEvent: e,
        });
      }
    }
    if ((layer === 'all' || layer === 'tasks') && canTasks) {
      for (const t of tasks.filter((x) => x.status !== 'done' && x.due_at)) {
        out.push({
          id: `task-${t.id}`,
          kind: 'task',
          title: t.title,
          at: t.due_at,
          subtitle: `Task deadline · ${t.assignee} (${t.priority})`,
        });
      }
    }
    return out.sort((a, b) => a.at.localeCompare(b.at));
  }, [events, tasks, layer, canTasks]);

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Calendar" showBack onBack={() => navigation.goBack()} />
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
          eyebrow="Shared agenda"
          title="Calendar"
          description="Team events and task deadlines synced live with Web."
          action={
            canCreate ? (
              <PrimaryButton label="+ Add event" onPress={() => setModalOpen(true)} />
            ) : undefined
          }
        />

        <View style={styles.chips}>
          {(['all', 'events', 'tasks'] as const)
            .filter((k) => k !== 'tasks' || canTasks)
            .map((k) => (
              <Pressable
                key={k}
                onPress={() => setLayer(k)}
                style={[styles.chip, layer === k && styles.chipActive]}
              >
                <Text style={[styles.chipText, layer === k && styles.chipTextActive]}>
                  {k === 'all' ? 'All items' : k === 'events' ? 'Team events' : 'Task deadlines'}
                </Text>
              </Pressable>
            ))}
        </View>

        <SectionCard title="Upcoming schedule" subtitle="Sorted chronologically">
          {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
          {loading ? (
            <View style={{ gap: 10 }}>
              <SkeletonCard lines={2} />
              <SkeletonCard lines={2} />
            </View>
          ) : items.length > 0 ? (
            <View style={{ gap: 10 }}>
              {items.map((item) => {
                const start = new Date(item.at);
                const dateBadge = start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                return (
                  <View key={item.id} style={styles.eventRow}>
                    <View
                      style={[
                        styles.dateTile,
                        item.kind === 'task' && { backgroundColor: colors.blueSoft },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dateText,
                          item.kind === 'task' && { color: colors.electric },
                        ]}
                      >
                        {dateBadge}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <StatusPill
                          label={item.kind === 'task' ? 'Task' : 'Event'}
                          tone={item.kind === 'task' ? 'blue' : 'purple'}
                        />
                      </View>
                      <Text style={[styles.eventTitle, { marginTop: 4 }]}>{item.title}</Text>
                      <Text style={styles.eventMeta}>{item.subtitle}</Text>
                    </View>
                    {item.kind === 'event' && canDelete && item.rawEvent ? (
                      <Pressable onPress={() => handleDelete(item.rawEvent!)} hitSlop={8}>
                        <Text style={styles.deleteText}>Delete</Text>
                      </Pressable>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ) : !error ? (
            <EmptyState body="No scheduled events or deadlines yet." />
          ) : null}
        </SectionCard>
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>New team event</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Meeting title"
              placeholderTextColor={colors.textMuted}
              style={styles.modalInput}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textMuted}
                style={[styles.modalInput, { flex: 1.3 }]}
              />
              <TextInput
                value={time}
                onChangeText={setTime}
                placeholder="HH:MM"
                placeholderTextColor={colors.textMuted}
                style={[styles.modalInput, { flex: 0.9 }]}
              />
            </View>
            <TextInput
              value={location}
              onChangeText={setLocation}
              placeholder="Meeting link or location"
              placeholderTextColor={colors.textMuted}
              style={styles.modalInput}
            />
            <View style={styles.modalBtns}>
              <PrimaryButton label="Cancel" tone="outline" onPress={() => setModalOpen(false)} style={{ flex: 1 }} />
              <PrimaryButton label="Add" loading={saving} onPress={() => void handleCreate()} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.base, paddingBottom: spacing.xxl },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.base },
  chip: { borderRadius: radii.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 7 },
  chipActive: { backgroundColor: colors.blueSoft, borderColor: colors.electric },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  chipTextActive: { color: colors.electric },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSubtle, padding: 14 },
  dateTile: { width: 52, height: 52, borderRadius: radii.lg, backgroundColor: colors.purpleSoft, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  dateText: { fontSize: 11, fontWeight: '900', color: colors.purpleText, textAlign: 'center' },
  eventTitle: { fontSize: 14, fontWeight: '800', color: colors.ink },
  eventMeta: { marginTop: 3, fontSize: 12, color: colors.textMuted },
  deleteText: { fontSize: 12, fontWeight: '700', color: colors.redText },
  backdrop: { flex: 1, backgroundColor: 'rgba(10, 23, 50, 0.55)', justifyContent: 'center', padding: spacing.lg },
  modalCard: { backgroundColor: colors.surface, borderRadius: radii.xxl, padding: spacing.xl, gap: 12 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: colors.ink, marginBottom: 4 },
  modalInput: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.lg, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, color: colors.ink },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
