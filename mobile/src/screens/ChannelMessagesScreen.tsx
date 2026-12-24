import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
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
import type { Message } from '@/types/api';
import type { RootStackParamList } from '@/types/navigation';
import { EmptyState, ErrorBanner, ScreenHeader } from '@/components/Ui';
import { colors, radii, spacing } from '@/theme/tokens';

type Nav = NativeStackNavigationProp<RootStackParamList, 'ChannelMessages'>;
type Route = RouteProp<RootStackParamList, 'ChannelMessages'>;

export function ChannelMessagesScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const insets = useSafeAreaInsets();
  const { channelId, channelName, description } = route.params;

  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        setError(null);
        const payload = await orbynixApi.channelMessages(channelId, signal);
        if (!signal?.aborted) {
          setMessages(payload.items);
        }
      } catch (err) {
        if (!signal?.aborted) {
          setError(err instanceof Error ? err.message : 'Unable to load messages.');
        }
      }
    },
    [channelId],
  );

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

  const handleSend = async () => {
    const body = draft.trim();
    if (!body || sending) return;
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
              {description ? (
                <Text style={styles.description}>{description}</Text>
              ) : null}
              {error ? (
                <ErrorBanner message={error} onRetry={() => void load()} />
              ) : null}
            </>
          }
          ListEmptyComponent={
            !error ? (
              <EmptyState
                headline="No messages yet"
                body={`Start the conversation in #${channelName}.`}
              />
            ) : null
          }
          renderItem={({ item }) => (
            <View style={styles.msgCard}>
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
            </View>
          )}
        />

        <View
          style={[
            styles.composer,
            { paddingBottom: Math.max(insets.bottom, 10) },
          ]}
        >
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
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  list: {
    padding: spacing.base,
    gap: 10,
    flexGrow: 1,
  },
  description: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
  msgCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  msgTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  sender: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
  },
  time: {
    fontSize: 11,
    color: colors.textMuted,
  },
  body: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textBody,
  },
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
  sendText: {
    color: colors.textOnDark,
    fontSize: 13,
    fontWeight: '800',
  },
});
