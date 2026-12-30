import React, { useCallback, useState } from 'react';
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
import { useAuth } from '@/auth/AuthContext';
import { useSmartPoll } from '@/hooks/useSmartPoll';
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
  SkeletonCard,
  StatusPill,
} from '@/components/Ui';
import { colors, radii, spacing } from '@/theme/tokens';

type Nav = NativeStackNavigationProp<RootStackParamList>;
const CHANNEL_TYPES = ['public', 'private', 'dm'] as const;

export function WorkspaceScreen() {
  const navigation = useNavigation<Nav>();
  const { canAccess } = useAuth();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(Boolean(API_BASE_URL));
  const [error, setError] = useState<string | null>(
    API_BASE_URL ? null : 'Production API URL is not configured.',
  );
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [channelName, setChannelName] = useState('');
  const [channelType, setChannelType] = useState<(typeof CHANNEL_TYPES)[number]>('public');
  const [channelDesc, setChannelDesc] = useState('');
  const [saving, setSaving] = useState(false);

  const canCreate = canAccess('connect_chat', 'create');
  const canSeeTeam = canAccess('team_members', 'view');

  const load = useCallback(async () => {
    if (!API_BASE_URL) {
      setLoading(false);
      return;
    }
    const results = await Promise.allSettled([
      orbynixApi.channels(),
      orbynixApi.integrations(),
      canSeeTeam ? orbynixApi.members() : Promise.resolve(null),
    ]);

    const [channelsRes, integrationsRes, membersRes] = results;
    if (channelsRes.status === 'fulfilled') setChannels(channelsRes.value.items);
    if (integrationsRes.status === 'fulfilled') setIntegrations(integrationsRes.value.items);
    if (membersRes.status === 'fulfilled' && membersRes.value) {
      setMembers(membersRes.value.items);
    }

    const firstRejected = results.find(
      (r): r is PromiseRejectedResult => r.status === 'rejected',
    );
    setError(
      firstRejected
        ? firstRejected.reason instanceof Error
          ? firstRejected.reason.message
          : 'Workspace API unavailable.'
        : null,
    );
    setLoading(false);
  }, [canSeeTeam]);

  useSmartPoll(load, 8000);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const handleCreateChannel = async () => {
    const slug = channelName.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-|-$/g, '');
    if (!slug) {
      Alert.alert('Invalid channel name', 'Use letters, numbers, dashes, or underscores.');
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const created = await orbynixApi.createChannel({
        name: slug,
        channel_type: channelType,
        description: channelDesc.trim() || null,
      });
      setChannels((prev) => [...prev, created]);
      setChannelName('');
      setChannelDesc('');
      setChannelType('public');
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
          eyebrow="Connect & collaborate"
          title="Workspace"
          description="Channels & DMs synced live with Web. Long-press any message inside a channel to create a Task, Defect, or Event."
          action={
            canCreate ? (
              <PrimaryButton label="+ New channel" onPress={() => setModalOpen(true)} />
            ) : undefined
          }
        />

        {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

        {loading ? (
          <View style={{ gap: 12 }}>
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
          </View>
        ) : (
          <>
            <SectionCard title="Channels & DMs" subtitle="Tap a channel to chat live">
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
                      <View
                        style={[
                          styles.hashTile,
                          channel.channel_type === 'dm' && { backgroundColor: colors.purpleSoft },
                        ]}
                      >
                        <Text
                          style={[
                            styles.hashText,
                            channel.channel_type === 'dm' && { color: colors.purpleText },
                          ]}
                        >
                          {channel.channel_type === 'dm' ? '@' : channel.channel_type === 'private' ? '•' : '#'}
                        </Text>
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
                <EmptyState
                  headline="No channels yet"
                  body={canCreate ? 'Tap + New channel to start collaborating.' : 'No channels available in this workspace yet.'}
                />
              )}
            </SectionCard>

            {canSeeTeam ? (
              <SectionCard
                title="Team directory"
                subtitle="Loaded live from workspace_members"
                actionLabel="Manage →"
                onAction={() => navigation.navigate('Team')}
                style={{ marginTop: spacing.base }}
              >
                {members.length > 0 ? (
                  <View style={{ gap: 8 }}>
                    {members.map((member) => (
                      <View key={member.id || member.user_id} style={styles.memberCard}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.memberName}>{member.display_name}</Text>
                          <Text style={styles.memberEmail}>{member.email}</Text>
                        </View>
                        <StatusPill label={member.role.replace(/_/g, ' ')} tone="blue" />
                      </View>
                    ))}
                  </View>
                ) : (
                  <EmptyState body="No team members loaded yet." />
                )}
              </SectionCard>
            ) : null}

            <SectionCard
              title="Integrations"
              subtitle="External connection status from backend"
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
                <EmptyState body="No external integrations configured yet." />
              )}
            </SectionCard>
          </>
        )}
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
            <View style={styles.chips}>
              {CHANNEL_TYPES.map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setChannelType(t)}
                  style={[styles.chip, channelType === t && styles.chipActive]}
                >
                  <Text style={[styles.chipText, channelType === t && styles.chipTextActive]}>{t}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={channelDesc}
              onChangeText={setChannelDesc}
              placeholder="Short description (optional)"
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
  chips: { flexDirection: 'row', gap: 8 },
  chip: { borderRadius: radii.pill, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 6 },
  chipActive: { backgroundColor: colors.blueSoft, borderColor: colors.electric },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase' },
  chipTextActive: { color: colors.electric },
  backdrop: { flex: 1, backgroundColor: 'rgba(10, 23, 50, 0.55)', justifyContent: 'center', padding: spacing.lg },
  modalCard: { backgroundColor: colors.surface, borderRadius: radii.xxl, padding: spacing.xl, gap: 12 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: colors.ink, marginBottom: 4 },
  modalInput: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.lg, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, color: colors.ink },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
