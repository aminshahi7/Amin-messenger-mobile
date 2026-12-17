import { Link, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, DeviceEventEmitter, Image, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Avatar, AppText, Notice } from '@/components/messenger-ui';
import { useAppTheme } from '@/context/theme-context';
import { apiFetch, responseError } from '@/lib/api';
import type { Contact, Profile } from '@/types/messenger';

export default function AppHeader() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [contactsLoaded, setContactsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const response = await apiFetch('/dashboard');
        if (!response.ok) throw new Error(await responseError(response, 'Profile could not be loaded'));
        const data = (await response.json()) as Profile;
        if (active) setProfile(data);
      } catch (loadError) {
        console.error('Could not load the current user:', loadError);
      }
    };
    void loadProfile();
    const subscription = DeviceEventEmitter.addListener('amin-messenger:profile-updated', () => void loadProfile());
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const searchContacts = async () => {
    if (contactsLoaded || loadingContacts) return;
    setContactsLoaded(true);
    setLoadingContacts(true);
    setError('');
    try {
      const response = await apiFetch('/dashboard/contacts');
      if (!response.ok) throw new Error(await responseError(response, 'Contacts could not be loaded'));
      setContacts((await response.json()) as Contact[]);
    } catch (loadError) {
      setContactsLoaded(false);
      setError(loadError instanceof Error ? loadError.message : 'Contacts could not be loaded');
    } finally {
      setLoadingContacts(false);
    }
  };

  const handleSearchChange = (value: string) => {
    setQuery(value);
    setError('');
    if (value.trim() && !contactsLoaded) {
      void searchContacts();
    }
  };

  const results = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return search
      ? contacts.filter((contact) => contact.firstName.toLocaleLowerCase().includes(search) || contact.email.toLocaleLowerCase().includes(search))
      : [];
  }, [contacts, query]);

  const openConversation = async (contact: Contact) => {
    setOpeningId(contact.id);
    setError('');
    try {
      const response = await apiFetch(`/chat/conversations/${contact.id}`, { method: 'POST' });
      if (!response.ok) throw new Error(await responseError(response, 'Could not open the chat'));
      const conversation = (await response.json()) as { id: number };
      setQuery('');
      router.push(`/(app)/conversation/${conversation.id}`);
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : 'Could not open the chat');
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.top}>
        <Link href="/(app)/dashboard" style={[styles.brand, { color: colors.primary }]}>
          <Image source={require('@/assets/images/messenger-logo.png')} style={styles.logo} resizeMode="contain" />
          <AppText bold>AminMessenger</AppText>
        </Link>
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" accessibilityLabel="Open profile" onPress={() => router.push('/(app)/profile')}>
            <Avatar name={profile?.firstName ?? 'A'} uri={profile?.profilePictureUrl} size={38} />
          </Pressable>
        </View>
      </View>
      <TextInput
        accessibilityLabel="Search contacts"
        placeholder="Search contacts to start a chat"
        placeholderTextColor={colors.textSecondary}
        value={query}
        onChangeText={handleSearchChange}
        style={[styles.search, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}
        returnKeyType="search"
      />
      {query.trim() ? (
        <View style={[styles.results, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {loadingContacts ? <ActivityIndicator color={colors.primary} style={styles.spinner} /> : null}
          {error ? <Notice error>{error}</Notice> : null}
          {!loadingContacts && !error && results.length === 0 ? <AppText muted style={styles.empty}>No contacts found.</AppText> : null}
          {results.slice(0, 5).map((contact) => (
            <Pressable
              key={contact.id}
              disabled={openingId !== null}
              onPress={() => void openConversation(contact)}
              style={({ pressed }) => [styles.result, pressed ? { opacity: 0.7 } : null]}>
              <Avatar name={contact.firstName} uri={contact.profilePictureUrl} size={36} />
              <View style={styles.resultText}>
                <AppText bold numberOfLines={1}>{contact.firstName}</AppText>
                <AppText muted numberOfLines={1} style={styles.email}>{contact.email}</AppText>
              </View>
              {openingId === contact.id ? <ActivityIndicator color={colors.primary} /> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { zIndex: 5, borderBottomWidth: 1, paddingHorizontal: 16, paddingBottom: 10 },
  top: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', fontSize: 19, fontWeight: '700' },
  logo: { width: 26, height: 26, marginRight: 7 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  search: { height: 42, borderRadius: 12, borderWidth: 1, paddingHorizontal: 13, fontSize: 14 },
  results: { position: 'absolute', top: 100, left: 16, right: 16, zIndex: 20, borderWidth: 1, borderRadius: 14, overflow: 'hidden', shadowColor: '#0f172a', shadowOpacity: 0.15, shadowRadius: 12, elevation: 8 },
  spinner: { margin: 14 },
  empty: { padding: 14, fontSize: 14 },
  result: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  resultText: { flex: 1 },
  email: { fontSize: 12, marginTop: 2 },
});
