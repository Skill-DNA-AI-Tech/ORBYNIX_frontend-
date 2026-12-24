import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/auth/AuthContext';
import { Logo } from '@/components/Logo';
import { PrimaryButton } from '@/components/Ui';
import { APP_VERSION_CODE, APP_VERSION_NAME, DOWNLOAD_PAGE_URL } from '@/config/env';
import { colors, radii, spacing } from '@/theme/tokens';

export function LoginScreen() {
  const { signIn, expiredNotice, clearExpiredNotice } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    clearExpiredNotice();
    setSubmitting(true);
    try {
      await signIn(email, password);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.logoWrap}>
            <Logo variant="dark" size="lg" />
          </View>

          <View style={styles.card}>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>Sign in to your workspace to continue.</Text>

            {expiredNotice ? (
              <View style={styles.expiredBox}>
                <Text style={styles.expiredText}>{expiredNotice}</Text>
              </View>
            ) : null}

            <View style={styles.form}>
              <View>
                <Text style={styles.label}>Work email</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@company.com"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                  style={styles.input}
                />
              </View>

              <View>
                <Text style={styles.label}>Password</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  autoComplete="password"
                  style={styles.input}
                />
              </View>

              <PrimaryButton
                label="Continue to workspace"
                onPress={handleSubmit}
                loading={submitting}
                style={{ marginTop: 6 }}
              />
            </View>

            <Text style={styles.footnote}>
              Authentication is managed by the production workspace configuration.
            </Text>
          </View>

          <View style={styles.footer}>
            <Text style={styles.versionText}>
              ORBYNIX Android · v{APP_VERSION_NAME} (build {APP_VERSION_CODE})
            </Text>
            {DOWNLOAD_PAGE_URL ? (
              <Pressable onPress={() => void Linking.openURL(DOWNLOAD_PAGE_URL)} hitSlop={8}>
                <Text style={styles.downloadLink}>Check latest APK on website →</Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxl,
  },
  logoWrap: {
    alignItems: 'center',
    marginBottom: 32,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xxl,
    padding: spacing.xl,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.ink,
    letterSpacing: -0.4,
  },
  subtitle: {
    marginTop: 6,
    fontSize: 14,
    color: colors.textMuted,
  },
  expiredBox: {
    marginTop: spacing.base,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.orangeBorder,
    backgroundColor: colors.orangeSoft,
    padding: 12,
  },
  expiredText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.orangeDark,
  },
  form: {
    marginTop: spacing.xl,
    gap: spacing.base,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textBody,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  footnote: {
    marginTop: spacing.lg,
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
  },
  footer: {
    marginTop: spacing.xl,
    alignItems: 'center',
    gap: 8,
  },
  versionText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textOnDarkMuted,
  },
  downloadLink: {
    fontSize: 12,
    fontWeight: '700',
    color: '#60a5fa',
  },
});
