import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/types/navigation';
import {
  PageHeading,
  PrimaryButton,
  ScreenHeader,
  SectionCard,
} from '@/components/Ui';
import { colors, radii, spacing } from '@/theme/tokens';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function InboxScreen() {
  const navigation = useNavigation<Nav>();

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Inbox" showBack onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PageHeading
          eyebrow="Customer communication"
          title="Inbox"
          description="Bring Gmail or Microsoft 365 conversations into the same operational workspace as customers and tasks."
        />

        <SectionCard
          title="Email integration required"
          subtitle="No email content is shown until an administrator connects a provider"
        >
          <View style={styles.dashed}>
            <Text style={styles.headline}>Connect Gmail or Outlook</Text>
            <Text style={styles.body}>
              ORBYNIX will request read-only mail access first. Sending messages and creating
              tasks from email should require an explicit user action.
            </Text>
            <PrimaryButton
              label="Open integrations"
              onPress={() =>
                navigation.navigate('MainTabs', { screen: 'Workspace' })
              }
              style={{ marginTop: spacing.base }}
            />
          </View>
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
  dashed: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
  },
  headline: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
  },
  body: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 20,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
