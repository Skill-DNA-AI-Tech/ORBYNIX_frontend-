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
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { orbynixApi } from '@/api/endpoints';
import { API_BASE_URL } from '@/config/env';
import type { Channel, Integration, TeamMember } from '@/types/api';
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
  const [channels, setChannels] = useState<Channel[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [error, setError] = useState<string | null>(
    API_BASE_URL ? null : 'Production API URL is not configured.',
  );
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [channelName, setChannelName] = useState('');
  const [channelDesc, setChannelDesc] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!API_BASE_URL) return;
    setError(null);
    const results = await Promise.allSettled([
      orbynixApi.channels(signal),
      orbynixApi.integrations(signal),
      orbynixApi.members(signal),
    ]);
    if (signal?.aborted) return;

    const [channelsRes, integrationsRes, membersRes] = results;
    if (channelsRes.status === 'fulfilled') setChannels(channelsRes.value.items);
    if (integrationsRes.status === 'fulfilled') setIntegrations(integrationsRes.value.items);
    if (membersRes.status === 'fulfilled') setMembers(membersRes.value.items);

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

  const handleCreateChannel = async () => {
    const slug = channelName.trim().toLowerCase().replace(/\s+/g, '-');
    if (!slug || saving) return;
    setSaving(true);
    try {
      const created = await orbynixApi.createChannel({
        name: slug,
        channel_type: 'public',
        description: channelDesc.trim() || null,
      });
      setChannels((prev) => [...prev, created]);
      setChannelName('');
      setChannelDesc('');
      setModalOpen(false);
    } catch (err) {
      Alert.alert('Unable to create channel', err instanceof Error ? err.message : 'Try again');
    } finally {
      setSaving(false);
    }
  };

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
          description="Live channels synced every 4 seconds with the website."
          action={
            <PrimaryButton label="+ New channel" onPress={() => setModalOpen(true)} />
          }
        />

        {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

        <SectionCard title="Channels" subtitle="Tap a channel to chat live">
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
          title="Team members"
          subtitle="Loaded live from workspace_members"
          style={{ marginTop: spacing.base }}
        >
          {members.length > 0 ? (
            <View style={{ gap: 8 }}>
              {members.map((member) => (
                <View key={member.user_id} style={styles.memberCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.memberName}>{member.display_name}</Text>
                    <Text style={styles.memberEmail}>{member.email}</Text>
                  </View>
                  <StatusPill label={member.role} tone="blue" />
                </View>
              ))}
            </View>
          ) : (
            <EmptyState body="No team members loaded yet." />
          )}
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
                  </View>
                );
              })}
            </View>
          ) : (
            <EmptyState body="Integration records will appear after migration." />
          )}
        </SectionCard>
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>New channel</Text>
            <TextInput
              value={channelName}
              onChangeText={setChannelName}
              placeholder="channel-name"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              style={styles.modalInput}
            />
            <TextInput
              value={channelDesc}
              onChangeText={setChannelDesc}
              placeholder="Short description"
              placeholderTextColor={colors.textMuted}
              style={styles.modalInput}
            />
            <View style={styles.modalBtns}>
              <PrimaryButton label="Cancel" tone="outline" onPress={() => setModalOpen(false)} style={{ flex: 1 }} />
              <PrimaryButton label="Create" loading={saving} onPress={() => void handleCreateChannel()} style={{ flex: 1 }} />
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
  channelRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSubtle, padding: 14 },
  hashTile: { width: 38, height: 38, borderRadius: radii.md, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  hashText: { fontSize: 17, fontWeight: '900', color: colors.electric },
  channelName: { fontSize: 14, fontWeight: '800', color: colors.ink },
  channelMeta: { marginTop: 2, fontSize: 12, color: colors.textMuted },
  memberCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderRadius: radii.lg, backgroundColor: colors.blueSoft, padding: spacing.base },
  memberName: { fontSize: 14, fontWeight: '800', color: colors.ink },
  memberEmail: { marginTop: 2, fontSize: 12, color: colors.textSecondary },
  integrationsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  integrationCard: { width: '48%', flexGrow: 1, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSubtle, padding: 14, alignItems: 'flex-start', gap: 8 },
  integrationTitle: { fontSize: 13, fontWeight: '800', color: colors.ink, textTransform: 'capitalize' },
  backdrop: { flex: 1, backgroundColor: 'rgba(10, 23, 50, 0.55)', justifyContent: 'center', padding: spacing.lg },
  modalCard: { backgroundColor: colors.surface, borderRadius: radii.xxl, padding: spacing.xl, gap: 12 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: colors.ink, marginBottom: 4 },
  modalInput: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.lg, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, color: colors.ink },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
