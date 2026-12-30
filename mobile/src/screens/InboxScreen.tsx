import React, { useCallback, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { orbynixApi } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthContext';
import { useSmartPoll } from '@/hooks/useSmartPoll';
import type { CalendarEvent, Defect, Integration, Task } from '@/types/api';
import type { RootStackParamList } from '@/types/navigation';
import {
  EmptyState,
  ErrorBanner,
  PageHeading,
  ScreenHeader,
  SectionCard,
  SkeletonCard,
  StatusPill,
} from '@/components/Ui';
import { colors, radii, spacing } from '@/theme/tokens';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function InboxScreen() {
  const navigation = useNavigation<Nav>();
  const { canAccess } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [defects, setDefects] = useState<Defect[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>([]);

  const canTasks = canAccess('projects_tasks');
  const canDefects = canAccess('defects_qa');
  const canCalendar = canAccess('calendar');

  const load = useCallback(async () => {
    const [tRes, dRes, eRes, iRes] = await Promise.allSettled([
      canTasks ? orbynixApi.tasks() : Promise.resolve(null),
      canDefects ? orbynixApi.defects() : Promise.resolve(null),
      canCalendar ? orbynixApi.calendarEvents() : Promise.resolve(null),
      orbynixApi.integrations(),
    ]);

    if (tRes.status === 'fulfilled' && tRes.value) {
      setTasks(
        tRes.value.items.filter(
          (t) => t.status !== 'done' && (t.priority === 'urgent' || t.priority === 'high' || t.status === 'blocked'),
        ),
      );
    }
    if (dRes.status === 'fulfilled' && dRes.value) {
      setDefects(
        dRes.value.items.filter((d) => d.status !== 'closed' && d.status !== 'verified'),
      );
    }
    if (eRes.status === 'fulfilled' && eRes.value) {
      const now = Date.now();
      setEvents(
        eRes.value.items
          .filter((e) => new Date(e.starts_at).getTime() >= now - 3600000)
          .slice(0, 5),
      );
    }
    if (iRes.status === 'fulfilled') setIntegrations(iRes.value.items);

    const failures = [tRes, dRes, eRes, iRes].filter((r) => r.status === 'rejected').length;
    setError(failures > 0 ? `Unable to refresh ${failures} feed source${failures === 1 ? '' : 's'}.` : null);
    setLoading(false);
  }, [canCalendar, canDefects, canTasks]);

  useSmartPoll(load, 15000);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Unified Inbox" showBack onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.electric]} />}
        showsVerticalScrollIndicator={false}
      >
        <PageHeading
          eyebrow="Activity & alerts"
          title="Unified Inbox"
          description="Live actionable items from your enabled modules. Tap any card to jump directly to it."
        />

        {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

        {loading ? (
          <View style={{ gap: 12 }}>
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
          </View>
        ) : (
          <>
            {canDefects ? (
              <SectionCard title="Open QA defects" subtitle="Actionable defects awaiting Dev / QA">
                {defects.length > 0 ? (
                  <View style={{ gap: 8 }}>
                    {defects.slice(0, 8).map((d) => (
                      <Pressable
                        key={d.id}
                        onPress={() => navigation.navigate('Defects')}
                        style={styles.row}
                      >
                        <StatusPill label={d.severity} tone={d.severity === 'critical' ? 'red' : 'orange'} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.rowTitle}>{d.title}</Text>
                          <Text style={styles.rowSub}>
                            {d.status.replace('_', ' ')} · Reported by {d.reporter_name}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                ) : (
                  <EmptyState body="No open QA defects." />
                )}
              </SectionCard>
            ) : null}

            {canTasks ? (
              <SectionCard
                title="High-priority & blocked tasks"
                subtitle="Open tasks needing immediate attention"
                style={{ marginTop: spacing.base }}
              >
                {tasks.length > 0 ? (
                  <View style={{ gap: 8 }}>
                    {tasks.slice(0, 8).map((t) => (
                      <Pressable
                        key={t.id}
                        onPress={() => navigation.navigate('MainTabs', { screen: 'Tasks' })}
                        style={styles.row}
                      >
                        <StatusPill
                          label={t.status === 'blocked' ? 'blocked' : t.priority}
                          tone={t.status === 'blocked' || t.priority === 'urgent' ? 'red' : 'purple'}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.rowTitle}>{t.title}</Text>
                          <Text style={styles.rowSub}>
                            {t.assignee} · Due {t.due_at ? new Date(t.due_at).toLocaleDateString() : '—'}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                ) : (
                  <EmptyState body="No urgent or blocked tasks." />
                )}
              </SectionCard>
            ) : null}

            {canCalendar ? (
              <SectionCard
                title="Upcoming calendar events"
                subtitle="Next scheduled team meetings"
                style={{ marginTop: spacing.base }}
              >
                {events.length > 0 ? (
                  <View style={{ gap: 8 }}>
                    {events.map((e) => (
                      <Pressable
                        key={e.id}
                        onPress={() => navigation.navigate('Calendar')}
                        style={styles.row}
                      >
                        <StatusPill label="Event" tone="blue" />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.rowTitle}>{e.title}</Text>
                          <Text style={styles.rowSub}>
                            {new Date(e.starts_at).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: 'numeric',
                              minute: '2-digit',
                            })}
                            {e.location ? ` · ${e.location}` : ''}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                ) : (
                  <EmptyState body="No upcoming calendar events." />
                )}
              </SectionCard>
            ) : null}

            <SectionCard
              title="Connected email & chat providers"
              subtitle="Live status from /api/v1/integrations"
              style={{ marginTop: spacing.base }}
            >
              {integrations.length > 0 ? (
                <View style={{ gap: 8 }}>
                  {integrations.map((i) => (
                    <View key={i.provider} style={styles.row}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.rowTitle}>{i.provider.replace(/_/g, ' ')}</Text>
                        <Text style={styles.rowSub}>{i.account_label || 'No external account linked'}</Text>
                      </View>
                      <StatusPill
                        label={i.status === 'connected' ? 'Connected' : 'Not connected'}
                        tone={i.status === 'connected' ? 'green' : 'slate'}
                      />
                    </View>
                  ))}
                </View>
              ) : (
                <EmptyState body="No external providers configured." />
              )}
            </SectionCard>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.base, paddingBottom: spacing.xxl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 12,
  },
  rowTitle: { fontSize: 13, fontWeight: '800', color: colors.ink, textTransform: 'capitalize' },
  rowSub: { marginTop: 2, fontSize: 11, color: colors.textMuted },
});
