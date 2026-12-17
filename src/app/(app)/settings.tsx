import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Card, ScreenTitle } from '@/components/messenger-ui';
import { useAuth } from '@/context/auth-context';
import { useAppTheme } from '@/context/theme-context';
import type { ThemeName } from '@/constants/theme';

export default function SettingsScreen() {
  const router = useRouter();
  const { logout } = useAuth();
  const { colors, theme, setTheme } = useAppTheme();
  const [savingTheme, setSavingTheme] = useState(false);

  const changeTheme = async (value: ThemeName) => {
    setSavingTheme(true);
    try {
      await setTheme(value);
    } catch (error) {
      console.error('Could not save theme preference:', error);
      Alert.alert('Could not save setting', 'Please try changing your appearance again.');
    } finally {
      setSavingTheme(false);
    }
  };

  const signOut = () => {
    Alert.alert('Log out?', 'You will need to sign in again to view your chats.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          void logout().then(() => router.replace('/(auth)/login')).catch((error: unknown) => {
            console.error('Could not log out:', error);
            Alert.alert('Could not log out', 'Please try again.');
          });
        },
      },
    ]);
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <ScreenTitle eyebrow="Preferences" title="Settings" detail="Personalize how Amin Messenger looks on this device." />
      <Card style={styles.card}>
        <View style={styles.heading}>
          <View style={[styles.icon, { backgroundColor: colors.messageOwn }]}><AppText style={{ color: colors.primary, fontSize: 22 }}>◐</AppText></View>
          <View style={{ flex: 1 }}>
            <AppText bold style={styles.cardTitle}>Appearance</AppText>
            <AppText muted style={styles.explanation}>Choose a light or dark theme. Your preference is saved on this device.</AppText>
          </View>
        </View>
        {(['light', 'dark'] as const).map((value) => {
          const selected = theme === value;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ selected, disabled: savingTheme }}
              disabled={savingTheme}
              onPress={() => void changeTheme(value)}
              style={[styles.themeChoice, { borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.messageOwn : colors.surface }]}>
              <View style={styles.choiceHeader}>
                <AppText bold>{value === 'light' ? 'Light mode' : 'Dark mode'}</AppText>
                <View style={[styles.radio, { borderColor: selected ? colors.primary : colors.textSecondary }]}>
                  {selected ? <View style={[styles.radioInner, { backgroundColor: colors.primary }]} /> : null}
                </View>
              </View>
              <View style={[styles.themePreview, { backgroundColor: value === 'light' ? '#ffffff' : '#020617', borderColor: value === 'light' ? '#e2e8f0' : '#334155' }]}>
                <View style={{ width: '25%', backgroundColor: value === 'light' ? '#f1f5f9' : '#0f172a' }} />
                <View style={styles.previewLines}>
                  <View style={{ width: '70%', height: 7, borderRadius: 4, backgroundColor: value === 'light' ? '#cbd5e1' : '#475569' }} />
                  <View style={{ width: '100%', height: 7, borderRadius: 4, backgroundColor: value === 'light' ? '#f1f5f9' : '#1e293b' }} />
                  <View style={{ width: '80%', height: 7, borderRadius: 4, backgroundColor: value === 'light' ? '#dbeafe' : '#1e3a8a' }} />
                </View>
              </View>
              <AppText muted style={styles.explanation}>{value === 'light' ? 'Bright, clean, and easy to read.' : 'A darker look for low-light environments.'}</AppText>
            </Pressable>
          );
        })}
      </Card>

      <Card style={styles.links}>
        <Link href="/(app)/profile" style={[styles.link, { color: colors.text }]}>👤  Your profile</Link>
        <Link href="/(app)/contacts" style={[styles.link, { color: colors.text }]}>👥  Contacts</Link>
        <Link href="/(app)/dashboard" style={[styles.link, { color: colors.text }]}>💬  Chats</Link>
        <Pressable onPress={signOut} style={styles.link}><AppText style={{ color: colors.danger }} bold>🚪  Log out</AppText></Pressable>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18, paddingBottom: 28, gap: 16 },
  card: { gap: 14, padding: 18 },
  heading: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 3 },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 17 },
  explanation: { fontSize: 13, lineHeight: 19, marginTop: 4 },
  themeChoice: { borderWidth: 1.5, borderRadius: 16, padding: 14, gap: 10 },
  choiceHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  radio: { width: 18, height: 18, borderWidth: 2, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  radioInner: { width: 8, height: 8, borderRadius: 4 },
  themePreview: { height: 72, borderWidth: 1, borderRadius: 12, flexDirection: 'row', overflow: 'hidden' },
  previewLines: { flex: 1, justifyContent: 'center', gap: 8, paddingHorizontal: 12 },
  links: { gap: 2, paddingVertical: 8 },
  link: { fontSize: 15, paddingVertical: 12, fontWeight: '600' },
});
