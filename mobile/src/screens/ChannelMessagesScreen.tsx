import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { orbynixApi } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthContext';
import { useSmartPoll } from '@/hooks/useSmartPoll';
import { DEFECT_SEVERITIES, TASK_PRIORITIES } from '@/lib/permissions';
import type { Message } from '@/types/api';
import type { RootStackParamList } from '@/types/navigation';
import { EmptyState, ErrorBanner, PrimaryButton, ScreenHeader, SkeletonCard } from '@/components/Ui';
import { colors, radii, spacing } from '@/theme/tokens';

type Nav = NativeStackNavigationProp<RootStackParamList, 'ChannelMessages'>;
type Route = RouteProp<RootStackParamList, 'ChannelMessages'>;

type CrossLinkMode = 'task' | 'defect' | 'event' | null;

export function ChannelMessagesScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const insets = useSafeAreaInsets();
  const { session, canAccess } = useAuth();
  const { channelId, channelName, description } = route.params;

  const canSend = canAccess('connect_chat', 'create');
  const canCreateTask = canAccess('projects_tasks', 'create');
  const canCreateDefect = canAccess('defects_qa', 'create');
  const canCreateEvent = canAccess('calendar', 'create');

  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cross-link modal state
  const [selectedMsg, setSelectedMsg] = useState<Message | null>(null);
  const [linkMode, setLinkMode] = useState<CrossLinkMode>(null);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkPriority, setLinkPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [linkSeverity, setLinkSeverity] = useState<'low' | 'medium' | 'high' | 'critical'>('high');
  const [linkSaving, setLinkSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const payload = await orbynixApi.channelMessages(channelId);
      setMessages(payload.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load messages.');
    } finally {
      setLoading(false);
    }
  }, [channelId]);

  useSmartPoll(load, 4000);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const handleSend = async () => {
    const body = draft.trim();
    if (!body || sending || !canSend) return;
    setSending(true);
    setError(null);
    try {
      const created = await orbynixApi.createChannelMessage(channelId, { body });
      setMessages((prev) => [...prev, created]);
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  const openCrossLinkSheet = (message: Message) => {
    const actions: { text: string; onPress?: () => void; style?: 'cancel' }[] = [];
    const snippet = message.body.slice(0, 80);

    if (canCreateTask) {
      actions.push({
        text: 'Create Task from Message',
        onPress: () => {
          setSelectedMsg(message);
          setLinkTitle(snippet);
          setLinkPriority('medium');
          setLinkMode('task');
        },
      });
    }
    if (canCreateDefect) {
      actions.push({
        text: 'Log Defect from Message',
        onPress: () => {
          setSelectedMsg(message);
          setLinkTitle(snippet);
          setLinkSeverity('high');
          setLinkMode('defect');
        },
      });
    }
    if (canCreateEvent) {
      actions.push({
        text: 'Schedule Event from Message',
        onPress: () => {
          setSelectedMsg(message);
          setLinkTitle(`Follow up: ${snippet.slice(0, 50)}`);
          setLinkMode('event');
        },
      });
    }

    if (actions.length === 0) {
      Alert.alert('No cross-link permissions', 'Your role does not have create permission for Tasks, Defects, or Calendar.');
      return;
    }

    actions.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert(
      `Action on message from ${message.sender_name}`,
      message.body.slice(0, 140),
      actions,
    );
  };

  const handleSaveCrossLink = async () => {
    if (!selectedMsg || !linkMode || !linkTitle.trim() || linkSaving) return;
    setLinkSaving(true);
    const quote = `From #${channelName} (${selectedMsg.sender_name}): "${selectedMsg.body}"`;
    try {
      if (linkMode === 'task') {
        await orbynixApi.createTask({
          title: linkTitle.trim(),
          description: quote,
          priority: linkPriority,
          status: 'todo',
          assignee: session?.displayName || 'Team',
          due_at: new Date(Date.now() + 86400000).toISOString(),
          channel_id: channelId,
          source_message_id: selectedMsg.id,
        });
        Alert.alert('Task created', 'Linked to this chat message and synced with Web.');
      } else if (linkMode === 'defect') {
        await orbynixApi.createDefect({
          title: linkTitle.trim(),
          description: quote,
          severity: linkSeverity,
          repro_steps: `Reported in #${channelName} by ${selectedMsg.sender_name}`,
          environment: 'Android APK',
          linked_channel_id: channelId,
          source_message_id: selectedMsg.id,
        });
        Alert.alert('Defect logged', 'Linked to this chat message and synced with Web QA.');
      } else if (linkMode === 'event') {
        const start = new Date(Date.now() + 3600000);
        const end = new Date(start.getTime() + 1800000);
        await orbynixApi.createCalendarEvent({
          title: linkTitle.trim(),
          starts_at: start.toISOString(),
          ends_at: end.toISOString(),
          location: `#${channelName}`,
          provider: 'internal',
        });
        Alert.alert('Event scheduled', 'Added to shared Calendar and synced with Web.');
      }
      setLinkMode(null);
      setSelectedMsg(null);
      setLinkTitle('');
    } catch (err) {
      Alert.alert('Action failed', err instanceof Error ? err.message : 'Unable to save.');
    } finally {
      setLinkSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={`# ${channelName}`}
        showBack
        onBack={() => navigation.goBack()}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.electric]}
              tintColor={colors.electric}
            />
          }
          ListHeaderComponent={
            <>
              <Text style={styles.description}>
                {description ? `${description} · ` : ''}Long-press any message to create a Task, Defect, or Event.
              </Text>
              {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
              {loading && messages.length === 0 ? (
                <View style={{ gap: 10 }}>
                  <SkeletonCard lines={2} />
                  <SkeletonCard lines={2} />
                </View>
              ) : null}
            </>
          }
          ListEmptyComponent={
            !loading && !error ? (
              <EmptyState
                headline="No messages yet"
                body={`Start the conversation in #${channelName}.`}
              />
            ) : null
          }
          renderItem={({ item }) => (
            <Pressable
              onLongPress={() => openCrossLinkSheet(item)}
              delayLongPress={260}
              style={({ pressed }) => [styles.msgCard, pressed && { backgroundColor: colors.blueSoft }]}
            >
              <View style={styles.msgTop}>
                <Text style={styles.sender}>{item.sender_name}</Text>
                <Text style={styles.time}>
                  {new Date(item.created_at).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
              <Text style={styles.body}>{item.body}</Text>
            </Pressable>
          )}
        />

        {canSend ? (
          <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={`Message #${channelName}`}
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={4000}
              style={styles.input}
            />
            <Pressable
              onPress={() => void handleSend()}
              disabled={!draft.trim() || sending}
              style={({ pressed }) => [
                styles.sendBtn,
                (!draft.trim() || sending) && { opacity: 0.45 },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text style={styles.sendText}>{sending ? '…' : 'Send'}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={[styles.readOnlyBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <Text style={styles.readOnlyText}>Read-only access in this channel.</Text>
          </View>
        )}
      </KeyboardAvoidingView>

      <Modal
        visible={Boolean(linkMode)}
        transparent
        animationType="fade"
        onRequestClose={() => setLinkMode(null)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {linkMode === 'task'
                ? 'Create task from message'
                : linkMode === 'defect'
                  ? 'Log defect from message'
                  : 'Schedule event from message'}
            </Text>
            <Text style={styles.modalQuote} numberOfLines={3}>
              {selectedMsg ? `"${selectedMsg.body}"` : ''}
            </Text>
            <TextInput
              value={linkTitle}
              onChangeText={setLinkTitle}
              placeholder="Title"
              placeholderTextColor={colors.textMuted}
              style={styles.modalInput}
            />
            {linkMode === 'task' ? (
              <View style={styles.chips}>
                {TASK_PRIORITIES.map((p) => (
                  <Pressable
                    key={p}
                    onPress={() => setLinkPriority(p)}
                    style={[styles.chip, linkPriority === p && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, linkPriority === p && styles.chipTextActive]}>{p}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            {linkMode === 'defect' ? (
              <View style={styles.chips}>
                {DEFECT_SEVERITIES.map((s) => (
                  <Pressable
                    key={s}
                    onPress={() => setLinkSeverity(s)}
                    style={[styles.chip, linkSeverity === s && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, linkSeverity === s && styles.chipTextActive]}>{s}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <View style={styles.modalBtns}>
              <PrimaryButton label="Cancel" tone="outline" onPress={() => setLinkMode(null)} style={{ flex: 1 }} />
              <PrimaryButton label="Save" loading={linkSaving} onPress={() => void handleSaveCrossLink()} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  list: { padding: spacing.base, gap: 10, flexGrow: 1 },
  description: { fontSize: 12, color: colors.textMuted, marginBottom: spacing.sm },
  msgCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  msgTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  sender: { fontSize: 13, fontWeight: '800', color: colors.ink },
  time: { fontSize: 11, color: colors.textMuted },
  body: { marginTop: 6, fontSize: 14, lineHeight: 20, color: colors.textBody },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: spacing.base,
    paddingTop: 10,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.surfaceMuted,
  },
  sendBtn: {
    height: 44,
    borderRadius: radii.lg,
    backgroundColor: colors.electric,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: { color: colors.textOnDark, fontSize: 13, fontWeight: '800' },
  readOnlyBar: {
    backgroundColor: colors.surfaceMuted,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.base,
    paddingTop: 12,
    alignItems: 'center',
  },
  readOnlyText: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  backdrop: { flex: 1, backgroundColor: 'rgba(10, 23, 50, 0.55)', justifyContent: 'center', padding: spacing.lg },
  modalCard: { backgroundColor: colors.surface, borderRadius: radii.xxl, padding: spacing.xl, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: colors.ink },
  modalQuote: { fontSize: 12, color: colors.textMuted, fontStyle: 'italic', backgroundColor: colors.canvas, borderRadius: radii.md, padding: 10 },
  modalInput: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.lg, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: colors.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: radii.pill, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 6 },
  chipActive: { backgroundColor: colors.blueSoft, borderColor: colors.electric },
  chipText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary, textTransform: 'capitalize' },
  chipTextActive: { color: colors.electric },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
