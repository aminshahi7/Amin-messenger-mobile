import { Link, Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ActionButton, AppText, Card, Field, Notice } from '@/components/messenger-ui';
import { useAuth } from '@/context/auth-context';
import { useAppTheme } from '@/context/theme-context';

export default function LoginScreen() {
  const router = useRouter();
  const { isAuthenticated, login } = useAuth();
  const { colors } = useAppTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) return <Redirect href="/(app)/dashboard" />;

  const submit = async () => {
    if (submitting) return;
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await login(email.trim(), password);
      router.replace('/(app)/dashboard');
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Login failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: colors.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.brand}>
          <Image source={require('@/assets/images/messenger-logo.png')} style={styles.brandLogo} resizeMode="contain" />
          <AppText style={styles.brandName} bold>Amin<Text style={{ color: colors.primary }}>Messenger</Text></AppText>
          <AppText muted style={styles.tagline}>Your people, within reach.</AppText>
        </View>

        <Card style={styles.formCard}>
          <AppText style={styles.title} bold>Login</AppText>
          <AppText muted style={styles.subtitle}>Sign in to pick up where you left off.</AppText>
          {error ? <Notice error>{error}</Notice> : null}
          <Field label="Email" value={email} onChangeText={setEmail} placeholder="name@example.com" autoCapitalize="none" keyboardType="email-address" autoComplete="email" returnKeyType="next" />
          <Field label="Password" value={password} onChangeText={setPassword} placeholder="Enter your password" secureTextEntry autoComplete="password" onSubmitEditing={() => void submit()} />
          <ActionButton title="Login" onPress={() => void submit()} loading={submitting} />
          <AppText muted style={styles.footer}>
            Don’t have an account?{' '}
            <Link href="/(auth)/signup" style={{ color: colors.primary, fontWeight: '700' }}>Sign up</Link>
          </AppText>
          <Link href="/(auth)/about" style={{ color: colors.textSecondary, textAlign: 'center', padding: 6 }}>About Amin Messenger</Link>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 22, paddingVertical: 36 },
  brand: { alignItems: 'center', marginBottom: 26 },
  brandLogo: { width: 78, height: 78, marginBottom: 12 },
  brandName: { fontSize: 24 },
  tagline: { marginTop: 6, fontSize: 14 },
  formCard: { gap: 16, padding: 22 },
  title: { fontSize: 25, textAlign: 'center' },
  subtitle: { fontSize: 14, textAlign: 'center', marginBottom: 2 },
  footer: { fontSize: 14, textAlign: 'center', marginTop: 2 },
});
