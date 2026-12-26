import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { orbynixApi } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthContext';
import { SITE_URL } from '@/config/env';
import { useSmartPoll } from '@/hooks/useSmartPoll';
import type { TeamMember } from '@/types/api';
import {
  EmptyState,
  ErrorBanner,
  PageHeading,
  PrimaryButton,
  ScreenHeader,
  StatusPill,
} from '@/components/Ui';
import { colors, radii, shadows, spacing, type AccentTone } from '@/theme/tokens';

const ASSIGNABLE_ROLES = ['company_admin', 'manager', 'developer', 'tester', 'member'] as const;

function statusTone(status?: string): AccentTone {
  if (status === 'active') return 'green';
  if (status === 'disabled') return 'red';
  return 'amber';
}

export function TeamScreen() {
  const navigation = useNavigation();
  const { session, canAccess } = useAuth();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [tempPassword, setTempPassword] = useState('');
  const [role, setRole] = useState<(typeof ASSIGNABLE_ROLES)[number]>('developer');

  const canCreate = canAccess('team_members', 'create');
  const canEdit = canAccess('team_members', 'edit');
  const canDelete = canAccess('team_members', 'delete');

  const load = useCallback(async () => {
    try {
      const payload = await orbynixApi.members();
      setMembers(payload.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load team members');
    }
  }, []);

  useSmartPoll(load, 15000);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const handleInvite = async () => {
    if (!fullName.trim() || !email.trim() || saving) return;
    setSaving(true);
    try {
      const created = await orbynixApi.inviteMember({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        role,
        department: department.trim() || null,
        temporary_password: tempPassword.trim() ? tempPassword : null,
        redirect_to: SITE_URL ? `${SITE_URL}/reset-password` : null,
      });
      setMembers((prev) => [...prev, created]);
      setFullName('');
      setEmail('');
      setTempPassword('');
      setModalOpen(false);
      Alert.alert(
        'Member added',
        tempPassword.trim()
          ? `${created.display_name} can sign in immediately as ${created.role}.`
          : `Invitation sent to ${created.email}.`,
      );
    } catch (err) {
      Alert.alert('Invite failed', err instanceof Error ? err.message : 'Try again');
    } finally {
      setSaving(false);
    }
  };

  const handleCycleRole = (member: TeamMember) => {
    if (!member.id || member.role === 'owner' || !canEdit) return;
    const idx = ASSIGNABLE_ROLES.indexOf(member.role as (typeof ASSIGNABLE_ROLES)[number]);
    const nextRole = ASSIGNABLE_ROLES[(idx + 1) % ASSIGNABLE_ROLES.length];
    Alert.alert(
      `Change role for ${member.display_name}?`,
      `Select new role or toggle access status:`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: `Set ${nextRole.replace('_', ' ')}`,
          onPress: () => {
            void orbynixApi
              .updateMember(member.id!, { role: nextRole })
              .then((updated) => setMembers((prev) => prev.map((m) => (m.id === member.id ? updated : m))))
              .catch((err) => Alert.alert('Update failed', err instanceof Error ? err.message : 'Try again'));
          },
        },
        {
          text: member.status === 'disabled' ? 'Enable account' : 'Disable account',
          onPress: () => {
            const nextStatus = member.status === 'disabled' ? 'active' : 'disabled';
            void orbynixApi
              .updateMember(member.id!, { status: nextStatus })
              .then((updated) => setMembers((prev) => prev.map((m) => (m.id === member.id ? updated : m))))
              .catch((err) => Alert.alert('Update failed', err instanceof Error ? err.message : 'Try again'));
          },
        },
      ],
    );
  };

  const handleDelete = (member: TeamMember) => {
    if (!member.id || member.role === 'owner' || member.user_id === session?.userId) return;
    Alert.alert('Remove member?', `Remove ${member.display_name} (${member.email})?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          void orbynixApi
            .deleteMember(member.id!)
            .then(() => setMembers((prev) => prev.filter((m) => m.id !== member.id)))
            .catch((err) => Alert.alert('Remove failed', err instanceof Error ? err.message : 'Try again'));
        },
      },
    ]);
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Team" showBack onBack={() => navigation.goBack()} />
      <FlatList
        data={members}
        keyExtractor={(item) => item.id || item.user_id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.electric]} />}
        ListHeaderComponent={
          <>
            <PageHeading
              eyebrow={session?.companyName || 'Corporate directory'}
              title="Team Members"
              description="Invite teammates and assign Developer, Tester, or Manager roles."
              action={canCreate ? <PrimaryButton label="+ Invite member" onPress={() => setModalOpen(true)} /> : undefined}
            />
            {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
          </>
        }
        ListEmptyComponent={<EmptyState body={error || 'No team members loaded yet.'} />}
        renderItem={({ item }) => {
          const isOwner = item.role === 'owner';
          const isSelf = item.user_id === session?.userId;
          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>
                    {item.display_name}
                    {isSelf ? ' (You)' : ''}
                  </Text>
                  <Text style={styles.email}>
                    {item.email}
                    {item.department ? ` · ${item.department}` : ''}
                  </Text>
                </View>
                <StatusPill label={item.status || 'active'} tone={statusTone(item.status)} />
              </View>

              <View style={styles.actionsRow}>
                <Pressable onPress={() => handleCycleRole(item)} disabled={!canEdit || isOwner}>
                  <StatusPill
                    label={`${item.role.replace('_', ' ')}${canEdit && !isOwner ? ' ↻' : ''}`}
                    tone="blue"
                  />
                </Pressable>
                {canDelete && !isOwner && !isSelf && item.id ? (
                  <Pressable onPress={() => handleDelete(item)} hitSlop={8}>
                    <Text style={styles.deleteText}>Remove</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          );
        }}
      />

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Invite team member</Text>
            <TextInput value={fullName} onChangeText={setFullName} placeholder="Full name" placeholderTextColor={colors.textMuted} style={styles.modalInput} />
            <TextInput value={email} onChangeText={setEmail} placeholder="employee@company.com" autoCapitalize="none" keyboardType="email-address" placeholderTextColor={colors.textMuted} style={styles.modalInput} />
            <TextInput value={department} onChangeText={setDepartment} placeholder="Department (e.g. Engineering)" placeholderTextColor={colors.textMuted} style={styles.modalInput} />
            <TextInput value={tempPassword} onChangeText={setTempPassword} placeholder="Temp password (optional, min 8)" secureTextEntry placeholderTextColor={colors.textMuted} style={styles.modalInput} />
            <View style={styles.chips}>
              {ASSIGNABLE_ROLES.map((r) => (
                <Pressable key={r} onPress={() => setRole(r)} style={[styles.chip, role === r && styles.chipActive]}>
                  <Text style={[styles.chipText, role === r && styles.chipTextActive]}>{r.replace('_', ' ')}</Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.modalBtns}>
              <PrimaryButton label="Cancel" tone="outline" onPress={() => setModalOpen(false)} style={{ flex: 1 }} />
              <PrimaryButton label="Invite" loading={saving} onPress={() => void handleInvite()} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  list: { padding: spacing.base, paddingBottom: spacing.xxl, gap: 12 },
  card: { backgroundColor: colors.surface, borderRadius: radii.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.base, ...shadows.card },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  name: { fontSize: 15, fontWeight: '800', color: colors.ink },
  email: { marginTop: 2, fontSize: 12, color: colors.textMuted },
  actionsRow: { marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  deleteText: { fontSize: 12, fontWeight: '700', color: colors.redText },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: radii.pill, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 10, paddingVertical: 6 },
  chipActive: { backgroundColor: colors.blueSoft, borderColor: colors.electric },
  chipText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary, textTransform: 'capitalize' },
  chipTextActive: { color: colors.electric },
  backdrop: { flex: 1, backgroundColor: 'rgba(10, 23, 50, 0.55)', justifyContent: 'center', padding: spacing.lg },
  modalCard: { backgroundColor: colors.surface, borderRadius: radii.xxl, padding: spacing.xl, gap: 10 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: colors.ink, marginBottom: 4 },
  modalInput: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.lg, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: colors.ink },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
