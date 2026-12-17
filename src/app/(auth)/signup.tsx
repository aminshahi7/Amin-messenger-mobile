import * as ImagePicker from 'expo-image-picker';
import { Link, Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { ActionButton, AppText, Card, Field, Notice } from '@/components/messenger-ui';
import ProfilePicturePicker from '@/components/profile-picture-picker';
import { API_BASE_URL, WEB_ORIGIN } from '@/constants/api';
import { useAuth } from '@/context/auth-context';
import { useAppTheme } from '@/context/theme-context';
import { appendNativeImage, responseError } from '@/lib/api';

export default function SignupScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { colors } = useAppTheme();
  const [username, setUsername] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [picture, setPicture] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) return <Redirect href="/(app)/dashboard" />;

  const submit = async () => {
    if (submitting) return;
    if (!username.trim() || !firstName.trim() || !lastName.trim() || !email.trim() || !password) {
      setError('Please complete all required fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    setError('');
    const user = { username: username.trim(), firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim(), password };
    const form = new FormData();
    form.append('user', new Blob([JSON.stringify(user)], { type: 'application/json' }));
    if (picture) {
      appendNativeImage(form, {
        uri: picture.uri,
        name: picture.fileName || 'profile-picture.jpg',
        type: picture.mimeType || 'image/jpeg',
      });
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/signup`, {
        method: 'POST',
        headers: { Origin: WEB_ORIGIN },
        body: form,
      });
      if (!response.ok) throw new Error(await responseError(response, 'Sign-up failed'));
      router.replace('/(auth)/login');
    } catch (signupError) {
      setError(signupError instanceof Error ? signupError.message : 'Sign-up failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: colors.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card style={styles.formCard}>
          <View style={styles.heading}>
            <View style={[styles.mark, { backgroundColor: colors.primary }]}><AppText style={styles.markText} bold>A</AppText></View>
            <AppText style={styles.title} bold>Create Account</AppText>
            <AppText muted>Create your AminMessenger account</AppText>
          </View>
          {error ? <Notice error>{error}</Notice> : null}
          <Field label="Username" value={username} onChangeText={setUsername} placeholder="Your username" autoCapitalize="none" autoComplete="username" maxLength={100} />
          <Field label="First name" value={firstName} onChangeText={setFirstName} placeholder="Your first name" autoComplete="given-name" maxLength={100} />
          <Field label="Last name" value={lastName} onChangeText={setLastName} placeholder="Your last name" autoComplete="family-name" maxLength={100} />
          <Field label="Email" value={email} onChangeText={setEmail} placeholder="name@example.com" autoCapitalize="none" keyboardType="email-address" autoComplete="email" maxLength={254} />
          <Field label="Password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry autoComplete="new-password" />
          <ProfilePicturePicker value={picture} onChange={setPicture} />
          <ActionButton title="Sign up" onPress={() => void submit()} loading={submitting} />
          <AppText muted style={styles.footer}>
            Already have an account?{' '}
            <Link href="/(auth)/login" style={{ color: colors.primary, fontWeight: '700' }}>Log in</Link>
          </AppText>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 24 },
  formCard: { gap: 14, padding: 20 },
  heading: { alignItems: 'center', gap: 8, marginBottom: 4 },
  mark: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  markText: { color: '#ffffff', fontSize: 22 },
  title: { fontSize: 24 },
  footer: { textAlign: 'center', marginTop: 2 },
});
