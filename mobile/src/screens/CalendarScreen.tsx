import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { orbynixApi } from '@/api/endpoints';
import { API_BASE_URL } from '@/config/env';
import type { CalendarEvent } from '@/types/api';
import {
  EmptyState,
  ErrorBanner,
  PageHeading,
  ScreenHeader,
  SectionCard,
} from '@/components/Ui';
import { colors, radii, spacing } from '@/theme/tokens';

export function CalendarScreen() {
  const navigation = useNavigation();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(
    API_BASE_URL ? null : 'Production API URL is not configured.',
  );

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!API_BASE_URL) return;
    try {
      setError(null);
      const payload = await orbynixApi.calendarEvents(signal);
      if (!signal?.aborted) setEvents(payload.items);
    } catch (err) {
      if (!signal?.aborted) {
        setError(err instanceof Error ? err.message : 'Calendar API unavailable.');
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
          description="One view for internal events and future Google Calendar or Microsoft 365 connections."
        />

        <SectionCard title="Upcoming events" subtitle="Tenant-scoped production events">
          {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
          {events.length > 0 ? (
            <View style={{ gap: 10 }}>
              {events.map((event) => {
                const start = new Date(event.starts_at);
                const dateBadge = start.toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                });
                const timeStr = start.toLocaleTimeString([], {
                  hour: 'numeric',
                  minute: '2-digit',
                });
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
                  </View>
                );
              })}
            </View>
          ) : !error ? (
            <EmptyState body="No production calendar events found. Connect a calendar from Workspace." />
          ) : null}
        </SectionCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    padding: spacing.base,
    paddingBottom: spacing.xxl,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 14,
  },
  dateTile: {
    width: 54,
    height: 54,
    borderRadius: radii.lg,
    backgroundColor: colors.purpleSoft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  dateText: {
    fontSize: 11,
    fontWeight: '900',
    color: colors.purpleText,
    textAlign: 'center',
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  eventMeta: {
    marginTop: 3,
    fontSize: 12,
    color: colors.textMuted,
  },
});
