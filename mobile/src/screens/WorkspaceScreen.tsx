import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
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
import { API_BASE_URL } from '@/config/env';
import type { Channel, Integration, MeResponse } from '@/types/api';
import type { RootStackParamList } from '@/types/navigation';
import { ChevronRightIcon } from '@/components/AppIcons';
import {
  EmptyState,
  ErrorBanner,
  PageHeading,
  PrimaryButton,
  ScreenHeader,
  SectionCard,
  StatusPill,
} from '@/components/Ui';
import { colors, radii, spacing } from '@/theme/tokens';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function WorkspaceScreen() {
  const navigation = useNavigation<Nav>();
  const { session } = useAuth();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [member, setMember] = useState<MeResponse | null>(null);
  const [error, setError] = useState<string | null>(
    API_BASE_URL ? null : 'Production API URL is not configured.',
  );
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!API_BASE_URL) return;
    setError(null);
    const results = await Promise.allSettled([
      orbynixApi.channels(signal),
      orbynixApi.integrations(signal),
      orbynixApi.me(signal),
    ]);
    if (signal?.aborted) return;

    const [channelsRes, integrationsRes, meRes] = results;
    if (channelsRes.status === 'fulfilled') setChannels(channelsRes.value.items);
    if (integrationsRes.status === 'fulfilled')
      setIntegrations(integrationsRes.value.items);
    if (meRes.status === 'fulfilled') setMember(meRes.value);

    const firstRejected = results.find(
      (r): r is PromiseRejectedResult => r.status === 'rejected',
    );
    if (firstRejected) {
      setError(
        firstRejected.reason instanceof Error
          ? firstRejected.reason.message
          : 'Workspace API unavailable.',
      );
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

  const displayName = member?.display_name ?? session?.displayName ?? 'Workspace Owner';
  const displayRole = member?.role ?? session?.role ?? 'owner';
  const displayEmail = session?.email ?? 'owner@orbynix.app';

  return (
    <View style={styles.screen}>
      <ScreenHeader />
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
          eyebrow="Collaboration hub"
          title="Workspace"
          description="A tenant-scoped collaboration layer for teams, channels, customer operations, and integrations."
        />

        {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

        <SectionCard title="Channels" subtitle="Slack and Teams-style collaboration">
          {channels.length > 0 ? (
            <View style={{ gap: 10 }}>
              {channels.map((channel) => (
                <Pressable
                  key={channel.id}
                  onPress={() =>
                    navigation.navigate('ChannelMessages', {
                      channelId: channel.id,
                      channelName: channel.name,
                      channelType: channel.channel_type,
                      description: channel.description,
                    })
                  }
                  style={({ pressed }) => [
                    styles.channelRow,
                    pressed && { backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  <View style={styles.hashTile}>
                    <Text style={styles.hashText}>#</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.channelName}>{channel.name}</Text>
                    <Text numberOfLines={2} style={styles.channelMeta}>
                      {channel.description || 'Workspace channel'} · {channel.channel_type}
                    </Text>
                  </View>
                  <ChevronRightIcon color={colors.textFaint} />
                </Pressable>
              ))}
            </View>
          ) : (
            <EmptyState body="No production channels available yet." />
          )}
        </SectionCard>

        <SectionCard
          title="Team and permissions"
          subtitle="Admin-controlled workspace access"
          style={{ marginTop: spacing.base }}
        >
          <View style={styles.memberCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.memberName}>{displayName}</Text>
              <Text style={styles.memberEmail}>{displayEmail}</Text>
            </View>
            <StatusPill label={displayRole} tone="blue" />
          </View>

          <Text style={styles.memberNote}>
            Owners can manage members, integrations, channels, and workspace settings. New users
            should be invited rather than sharing test credentials.
          </Text>

          <PrimaryButton
            label="Invite teammate"
            tone="ink"
            style={{ marginTop: spacing.md }}
            onPress={() =>
              Alert.alert(
                'Invite teammate',
                'Team invitations will be enabled once multi-user Supabase JWT auth is configured on the backend.',
              )
            }
          />
        </SectionCard>

        <SectionCard
          title="Integrations"
          subtitle="Connect calendar, email, Slack, or Microsoft Teams"
          style={{ marginTop: spacing.base }}
        >
          {integrations.length > 0 ? (
            <View style={styles.integrationsGrid}>
              {integrations.map((integration) => {
                const connected = integration.status === 'connected';
                return (
                  <View key={integration.provider} style={styles.integrationCard}>
                    <Text style={styles.integrationTitle}>
                      {integration.provider.replace(/_/g, ' ')}
                    </Text>
                    <StatusPill
                      label={connected ? 'Connected' : 'Not connected'}
                      tone={connected ? 'green' : 'slate'}
                    />
                    <Pressable
                      onPress={() =>
                        Alert.alert(
                          integration.provider.replace(/_/g, ' '),
                          'OAuth provider connections are configured server-side to protect tokens.',
                        )
                      }
                      style={{ marginTop: 10 }}
                    >
                      <Text style={styles.integrationAction}>
                        {connected ? 'Manage →' : 'Connect →'}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ) : (
            <EmptyState body="Integration records will appear after the Supabase migration is applied." />
          )}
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
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 14,
  },
  hashTile: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hashText: {
    fontSize: 17,
    fontWeight: '900',
    color: colors.electric,
  },
  channelName: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  channelMeta: {
    marginTop: 2,
    fontSize: 12,
    color: colors.textMuted,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: radii.lg,
    backgroundColor: colors.blueSoft,
    padding: spacing.base,
  },
  memberName: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  memberEmail: {
    marginTop: 2,
    fontSize: 12,
    color: colors.textSecondary,
  },
  memberNote: {
    marginTop: spacing.md,
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
  },
  integrationsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  integrationCard: {
    width: '48%',
    flexGrow: 1,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 14,
    alignItems: 'flex-start',
    gap: 8,
  },
  integrationTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
    textTransform: 'capitalize',
  },
  integrationAction: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.electric,
  },
});
