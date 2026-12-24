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
  const { signIn, signUp, expiredNotice, clearExpiredNotice } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    clearExpiredNotice();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await signUp({
          email,
          password,
          full_name: fullName,
          company_name: companyName,
          business_model: 'corporate_office',
        });
      } else {
        await signIn(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.logoWrap}>
            <Logo variant="dark" size="lg" />
          </View>

          <View style={styles.card}>
            <Text style={styles.title}>{mode === 'login' ? 'Welcome back' : 'Create workspace'}</Text>
            <Text style={styles.subtitle}>
              {mode === 'login'
                ? 'Sign in with your Supabase Auth workspace account.'
                : 'Register your Corporate Office workspace as Owner.'}
            </Text>

            {expiredNotice ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{expiredNotice}</Text>
              </View>
            ) : null}
            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.form}>
              {mode === 'signup' ? (
                <>
                  <View>
                    <Text style={styles.label}>Full name</Text>
                    <TextInput
                      value={fullName}
                      onChangeText={setFullName}
                      placeholder="Alex Morgan"
                      placeholderTextColor={colors.textMuted}
                      style={styles.input}
                    />
                  </View>
                  <View>
                    <Text style={styles.label}>Company name</Text>
                    <TextInput
                      value={companyName}
                      onChangeText={setCompanyName}
                      placeholder="Acme Software Pvt Ltd"
                      placeholderTextColor={colors.textMuted}
                      style={styles.input}
                    />
                  </View>
                </>
              ) : null}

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
                label={mode === 'login' ? 'Sign in to workspace' : 'Create company workspace'}
                onPress={() => void handleSubmit()}
                loading={submitting}
                style={{ marginTop: 6 }}
              />
            </View>

            <Pressable
              onPress={() => {
                setError(null);
                setMode((m) => (m === 'login' ? 'signup' : 'login'));
              }}
              style={{ marginTop: spacing.base, alignItems: 'center' }}
            >
              <Text style={styles.switchText}>
                {mode === 'login' ? 'New company? Create workspace' : 'Already have an account? Sign in'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.footer}>
            <Text style={styles.versionText}>
              ORBYNIX Android · v{APP_VERSION_NAME} (build {APP_VERSION_CODE})
            </Text>
            {DOWNLOAD_PAGE_URL ? (
              <Pressable onPress={() => void Linking.openURL(DOWNLOAD_PAGE_URL)} hitSlop={8}>
                <Text style={styles.downloadLink}>Download Updated APK →</Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.ink },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.xxl },
  logoWrap: { alignItems: 'center', marginBottom: 28 },
  card: { backgroundColor: colors.surface, borderRadius: radii.xxl, padding: spacing.xl },
  title: { fontSize: 24, fontWeight: '900', color: colors.ink, letterSpacing: -0.4 },
  subtitle: { marginTop: 6, fontSize: 13, color: colors.textMuted },
  errorBox: { marginTop: spacing.base, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.orangeBorder, backgroundColor: colors.orangeSoft, padding: 12 },
  errorText: { fontSize: 12, fontWeight: '700', color: colors.orangeDark },
  form: { marginTop: spacing.lg, gap: spacing.md },
  label: { fontSize: 12, fontWeight: '700', color: colors.textBody, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.lg, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, color: colors.ink },
  switchText: { fontSize: 12, fontWeight: '700', color: colors.electric },
  footer: { marginTop: spacing.xl, alignItems: 'center', gap: 8 },
  versionText: { fontSize: 11, fontWeight: '600', color: colors.textOnDarkMuted },
  downloadLink: { fontSize: 12, fontWeight: '700', color: '#60a5fa' },
});
