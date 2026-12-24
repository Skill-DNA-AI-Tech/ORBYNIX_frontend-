import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { moduleMockAdapters } from '@/api/mocks';
import type { RootStackParamList } from '@/types/navigation';
import {
  EmptyState,
  PageHeading,
  ScreenHeader,
  SectionCard,
} from '@/components/Ui';
import { colors, radii, shadows, spacing } from '@/theme/tokens';

type Route = RouteProp<RootStackParamList, 'ModulePlaceholder'>;

export function ModulePlaceholderScreen() {
  const navigation = useNavigation();
  const route = useRoute<Route>();
  const meta = moduleMockAdapters[route.params.section];

  return (
    <View style={styles.screen}>
      <ScreenHeader title={meta.title} showBack onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PageHeading
          eyebrow={meta.eyebrow}
          title={meta.title}
          description={meta.description}
        />

        <View style={styles.statsStack}>
          <View style={styles.darkCard}>
            <Text style={styles.darkLabel}>{meta.statLabel}</Text>
            <Text style={styles.darkValue}>—</Text>
            <Text style={styles.darkSub}>Not configured</Text>
          </View>

          <View style={styles.rowCards}>
            <View style={styles.whiteCard}>
              <Text style={styles.cardLabel}>Data source</Text>
              <Text style={styles.cardValue}>Supabase</Text>
              <Text style={styles.cardNote}>Tenant-scoped records.</Text>
            </View>
            <View style={styles.whiteCard}>
              <Text style={styles.cardLabel}>Sync status</Text>
              <Text style={styles.cardValue}>Pending</Text>
              <Text style={styles.cardNote}>No sample data shown.</Text>
            </View>
          </View>
        </View>

        <SectionCard
          title={`Recent ${meta.title.toLowerCase()} activity`}
          subtitle="This module has no production table yet"
          style={{ marginTop: spacing.base }}
        >
          <EmptyState headline={meta.emptyHeadline} body={meta.emptyBody} />
        </SectionCard>

        <Text style={styles.footerTag}>PRODUCTION WORKSPACE · NO DEMO RECORDS</Text>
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
  statsStack: {
    gap: 12,
  },
  darkCard: {
    backgroundColor: colors.ink,
    borderRadius: radii.xl,
    padding: spacing.lg,
  },
  darkLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: colors.textOnDarkMuted,
  },
  darkValue: {
    marginTop: 12,
    fontSize: 30,
    fontWeight: '900',
    color: colors.textOnDark,
  },
  darkSub: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '600',
    color: colors.greenOnDark,
  },
  rowCards: {
    flexDirection: 'row',
    gap: 12,
  },
  whiteCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.base,
    ...shadows.card,
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    color: colors.textMuted,
  },
  cardValue: {
    marginTop: 10,
    fontSize: 19,
    fontWeight: '900',
    color: colors.ink,
  },
  cardNote: {
    marginTop: 4,
    fontSize: 11,
    color: colors.textMuted,
  },
  footerTag: {
    marginTop: spacing.xl,
    textAlign: 'center',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.8,
    color: colors.textFaint,
  },
});
