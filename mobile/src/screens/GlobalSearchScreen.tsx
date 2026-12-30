import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { orbynixApi } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthContext';
import type { CalendarEvent, Channel, Customer, Defect, Task, TeamMember } from '@/types/api';
import type { RootStackParamList } from '@/types/navigation';
import {
  EmptyState,
  ErrorBanner,
  ScreenHeader,
  SkeletonCard,
  StatusPill,
} from '@/components/Ui';
import { colors, radii, spacing } from '@/theme/tokens';

type Nav = NativeStackNavigationProp<RootStackParamList>;

type SearchResult = {
  id: string;
  category: string;
  tone: 'blue' | 'purple' | 'red' | 'green' | 'amber' | 'slate';
  title: string;
  subtitle: string;
  onPress: () => void;
};

export function GlobalSearchScreen() {
  const navigation = useNavigation<Nav>();
  const { canAccess } = useAuth();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [channels, setChannels] = useState<Channel[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [defects, setDefects] = useState<Defect[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);

  const load = useCallback(async () => {
    setError(null);
    const [chRes, tRes, dRes, cRes, eRes, mRes] = await Promise.allSettled([
      canAccess('connect_chat') ? orbynixApi.channels() : Promise.resolve(null),
      canAccess('projects_tasks') ? orbynixApi.tasks() : Promise.resolve(null),
      canAccess('defects_qa') ? orbynixApi.defects() : Promise.resolve(null),
      canAccess('customers_crm') ? orbynixApi.customers() : Promise.resolve(null),
      canAccess('calendar') ? orbynixApi.calendarEvents() : Promise.resolve(null),
      canAccess('team_members') ? orbynixApi.members() : Promise.resolve(null),
    ]);

    if (chRes.status === 'fulfilled' && chRes.value) setChannels(chRes.value.items);
    if (tRes.status === 'fulfilled' && tRes.value) setTasks(tRes.value.items);
    if (dRes.status === 'fulfilled' && dRes.value) setDefects(dRes.value.items);
    if (cRes.status === 'fulfilled' && cRes.value) setCustomers(cRes.value.items);
    if (eRes.status === 'fulfilled' && eRes.value) setEvents(eRes.value.items);
    if (mRes.status === 'fulfilled' && mRes.value) setMembers(mRes.value.items);

    const failures = [chRes, tRes, dRes, cRes, eRes, mRes].filter(
      (r) => r.status === 'rejected',
    ).length;
    if (failures > 0) {
      setError(`Some sources (${failures}) could not be searched right now.`);
    }
    setLoading(false);
  }, [canAccess]);

  useEffect(() => {
    void load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const out: SearchResult[] = [];

    for (const c of channels) {
      if (!q || c.name.toLowerCase().includes(q) || (c.description || '').toLowerCase().includes(q)) {
        out.push({
          id: `ch-${c.id}`,
          category: 'Channel',
          tone: 'blue',
          title: `# ${c.name}`,
          subtitle: c.description || c.channel_type,
          onPress: () =>
            navigation.navigate('ChannelMessages', {
              channelId: c.id,
              channelName: c.name,
              channelType: c.channel_type,
              description: c.description,
            }),
        });
      }
    }

    for (const t of tasks) {
      if (!q || t.title.toLowerCase().includes(q) || t.assignee.toLowerCase().includes(q)) {
        out.push({
          id: `task-${t.id}`,
          category: 'Task',
          tone: 'purple',
          title: t.title,
          subtitle: `${t.assignee} · ${t.status.replace('_', ' ')} · ${t.priority}`,
          onPress: () => navigation.navigate('MainTabs', { screen: 'Tasks' }),
        });
      }
    }

    for (const d of defects) {
      if (
        !q ||
        d.title.toLowerCase().includes(q) ||
        (d.assignee_name || '').toLowerCase().includes(q) ||
        d.reporter_name.toLowerCase().includes(q)
      ) {
        out.push({
          id: `def-${d.id}`,
          category: 'Defect',
          tone: 'red',
          title: d.title,
          subtitle: `${d.severity} · ${d.status.replace('_', ' ')} · ${d.reporter_name}`,
          onPress: () => navigation.navigate('Defects'),
        });
      }
    }

    for (const c of customers) {
      if (!q || c.name.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q)) {
        out.push({
          id: `cust-${c.id}`,
          category: 'Customer',
          tone: 'green',
          title: c.name,
          subtitle: `${c.industry} · ${c.status.replace('_', ' ')} · ${c.health_score}%`,
          onPress: () => navigation.navigate('MainTabs', { screen: 'Customers' }),
        });
      }
    }

    for (const e of events) {
      if (!q || e.title.toLowerCase().includes(q) || (e.location || '').toLowerCase().includes(q)) {
        out.push({
          id: `ev-${e.id}`,
          category: 'Event',
          tone: 'amber',
          title: e.title,
          subtitle: `${new Date(e.starts_at).toLocaleDateString()} · ${e.location || e.provider}`,
          onPress: () => navigation.navigate('Calendar'),
        });
      }
    }

    for (const m of members) {
      if (
        !q ||
        m.display_name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
      ) {
        out.push({
          id: `mem-${m.id || m.user_id}`,
          category: 'Member',
          tone: 'slate',
          title: m.display_name,
          subtitle: `${m.email} · ${m.role.replace('_', ' ')}`,
          onPress: () => navigation.navigate('Team'),
        });
      }
    }

    return q ? out : out.slice(0, 20);
  }, [channels, customers, defects, events, members, navigation, query, tasks]);

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Global Search" showBack onBack={() => navigation.goBack()} />
      <View style={styles.searchWrap}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search channels, tasks, defects, customers, events, team…"
          placeholderTextColor={colors.textMuted}
          autoFocus
          style={styles.searchInput}
        />
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.electric]} />}
      >
        {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
        {loading ? (
          <View style={{ gap: 10 }}>
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
          </View>
        ) : results.length > 0 ? (
          <View style={{ gap: 10 }}>
            {results.map((r) => (
              <Pressable
                key={r.id}
                onPress={r.onPress}
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.blueSoft }]}
              >
                <StatusPill label={r.category} tone={r.tone} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{r.title}</Text>
                  <Text numberOfLines={1} style={styles.sub}>{r.subtitle}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        ) : (
          <EmptyState
            headline="No matching records"
            body={query.trim() ? `Nothing found for "${query.trim()}".` : 'Your enabled modules have no records yet.'}
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  searchWrap: {
    paddingHorizontal: spacing.base,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchInput: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.ink,
  },
  content: { padding: spacing.base, paddingBottom: spacing.xxl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  title: { fontSize: 14, fontWeight: '800', color: colors.ink },
  sub: { marginTop: 2, fontSize: 12, color: colors.textMuted },
});
