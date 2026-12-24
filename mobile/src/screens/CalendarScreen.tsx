import React, { useCallback, useEffect, useState } from 'react';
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
import { useSmartPoll } from '@/hooks/useSmartPoll';
import { API_BASE_URL } from '@/config/env';
import type { CalendarEvent } from '@/types/api';
import {
  EmptyState,
  ErrorBanner,
  PageHeading,
  PrimaryButton,
  ScreenHeader,
  SectionCard,
} from '@/components/Ui';
import { colors, radii, spacing } from '@/theme/tokens';

export function CalendarScreen() {
  const navigation = useNavigation();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [error, setError] = useState<string | null>(
    API_BASE_URL ? null : 'Production API URL is not configured.',
  );

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!API_BASE_URL) return;
    try {
      const payload = await orbynixApi.calendarEvents(signal);
      if (!signal?.aborted) {
        setEvents(payload.items);
        setError(null);
      }
    } catch (err) {
      if (!signal?.aborted) {
        setError(err instanceof Error ? err.message : 'Calendar API unavailable.');
      }
    }
  }, []);

  useSmartPoll(load, 15000);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const handleCreate = async () => {
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      const start = new Date(Date.now() + 3600000);
      const end = new Date(start.getTime() + 1800000);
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
          eyebrow="Time and commitments"
          title="Calendar"
          description="Shared team events synced live with the website."
          action={<PrimaryButton label="+ Add event" onPress={() => setModalOpen(true)} />}
        />

        <SectionCard title="Upcoming events" subtitle="Tenant-scoped production events">
          {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
          {events.length > 0 ? (
            <View style={{ gap: 10 }}>
              {events.map((event) => {
                const start = new Date(event.starts_at);
                const dateBadge = start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                const timeStr = start.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
                return (
                  <View key={event.id} style={styles.eventRow}>
                    <View style={styles.dateTile}>
                      <Text style={styles.dateText}>{dateBadge}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.eventTitle}>{event.title}</Text>
                      <Text style={styles.eventMeta}>
                        {timeStr} · {event.location || event.provider}
                      </Text>
                    </View>
                    <Pressable onPress={() => handleDelete(event)} hitSlop={8}>
                      <Text style={styles.deleteText}>Delete</Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ) : !error ? (
            <EmptyState body="No production calendar events found. Tap + Add event above." />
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
