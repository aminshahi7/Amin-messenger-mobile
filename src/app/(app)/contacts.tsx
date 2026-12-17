import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';

import { ActionButton, Avatar, AppText, Card, Field, LoadingState, Notice, ScreenTitle } from '@/components/messenger-ui';
import { useAppTheme } from '@/context/theme-context';
import { apiFetch, responseError } from '@/lib/api';
import type { Contact } from '@/types/messenger';

export default function ContactsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingEmail, setDeletingEmail] = useState('');
  const [openingId, setOpeningId] = useState<number | null>(null);

  const loadContacts = useCallback(async () => {
    try {
      const response = await apiFetch('/dashboard/contacts');
      if (!response.ok) throw new Error(await responseError(response, 'Contacts could not be loaded'));
      setContacts((await response.json()) as Contact[]);
      setError('');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Contacts could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadContacts();
  }, [loadContacts]));

  const suggestions = useMemo(() => {
    const search = email.trim().toLocaleLowerCase();
    return search ? contacts.filter((contact) => contact.firstName.toLocaleLowerCase().includes(search) || contact.email.toLocaleLowerCase().includes(search)).slice(0, 5) : [];
  }, [contacts, email]);

  const openConversation = async (contact: Contact) => {
    setOpeningId(contact.id);
    try {
      const response = await apiFetch(`/chat/conversations/${contact.id}`, { method: 'POST' });
      if (!response.ok) throw new Error(await responseError(response, 'Could not open the chat'));
      const conversation = (await response.json()) as { id: number };
      router.push(`/(app)/conversation/${conversation.id}`);
    } catch (openError) {
      Alert.alert('Could not open chat', openError instanceof Error ? openError.message : 'Please try again.');
    } finally {
      setOpeningId(null);
    }
  };

  const addContact = async () => {
    const address = email.trim();
    if (!address || saving) return;
    setSaving(true);
    try {
      const response = await apiFetch('/dashboard/add-contact', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: address,
      });
      if (!response.ok) throw new Error(await responseError(response, 'Could not add contact'));
      setModalOpen(false);
      setEmail('');
      setLoading(true);
      await loadContacts();
    } catch (addError) {
      Alert.alert('Could not add contact', addError instanceof Error ? addError.message : 'Please check the email and try again.');
    } finally {
      setSaving(false);
    }
  };

  const deleteContact = (contact: Contact) => {
    Alert.alert('Delete contact?', `Remove ${contact.firstName} from your contacts?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setDeletingEmail(contact.email);
            try {
              const response = await apiFetch('/dashboard/delete-contact', {
                method: 'DELETE',
                headers: { 'Content-Type': 'text/plain' },
                body: contact.email,
              });
              if (!response.ok) throw new Error(await responseError(response, 'Could not delete contact'));
              setContacts((current) => current.filter((entry) => entry.email !== contact.email));
            } catch (deleteError) {
              Alert.alert('Could not delete contact', deleteError instanceof Error ? deleteError.message : 'Please try again.');
            } finally {
              setDeletingEmail('');
            }
          })();
        },
      },
    ]);
  };

  const renderContact = ({ item }: { item: Contact }) => (
    <Pressable disabled={openingId !== null} onPress={() => void openConversation(item)} style={({ pressed }) => pressed ? styles.pressed : null}>
      <Card style={styles.contactCard}>
        <Avatar name={item.firstName} uri={item.profilePictureUrl} size={48} />
        <View style={styles.contactText}>
          <AppText bold numberOfLines={1}>{item.firstName}</AppText>
          <AppText muted style={styles.email} numberOfLines={1}>{item.email}</AppText>
        </View>
        {openingId === item.id || deletingEmail === item.email ? <ActivityIndicator color={colors.primary} /> : (
          <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${item.firstName}`} hitSlop={8} onPress={() => deleteContact(item)} style={styles.delete}>
            <AppText style={{ color: colors.danger, fontSize: 19 }}>×</AppText>
          </Pressable>
        )}
      </Card>
    </Pressable>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <FlatList
        data={contacts}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderContact}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.heading}>
            <ScreenTitle eyebrow="People" title="Contacts" detail="Find your people and start a conversation." />
            <ActionButton title="+  Add contact" onPress={() => setModalOpen(true)} />
          </View>
        }
        ListEmptyComponent={loading || !error ? (loading ? <LoadingState label="Loading contacts…" /> : <AppText muted style={styles.empty}>No contacts yet. Add a contact by email to get started.</AppText>) : undefined}
        ListFooterComponent={error ? <Notice error>{error}</Notice> : undefined}
        refreshing={loading}
        onRefresh={() => {
          setLoading(true);
          void loadContacts();
        }}
      />

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modal, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <AppText bold style={styles.modalTitle}>Add Contact</AppText>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setModalOpen(false)}>
                <AppText muted style={styles.close}>×</AppText>
              </Pressable>
            </View>
            <Field label="Email address" value={email} onChangeText={setEmail} placeholder="Search by email…" autoCapitalize="none" keyboardType="email-address" />
            {suggestions.map((contact) => (
              <Pressable key={contact.id} onPress={() => setEmail(contact.email)} style={styles.suggestion}>
                <Avatar name={contact.firstName} uri={contact.profilePictureUrl} size={34} />
                <View><AppText bold>{contact.firstName}</AppText><AppText muted style={styles.email}>{contact.email}</AppText></View>
              </Pressable>
            ))}
            <ActionButton title="Add" onPress={() => void addContact()} loading={saving} />
            <AppText muted style={styles.helper}>An account email address is required.</AppText>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { padding: 16, paddingBottom: 24, gap: 11 },
  heading: { gap: 4, marginBottom: 10 },
  contactCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16 },
  contactText: { flex: 1, gap: 3 },
  email: { fontSize: 12 },
  delete: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  empty: { textAlign: 'center', padding: 28, lineHeight: 21 },
  pressed: { opacity: 0.75 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 20 },
  modal: { borderRadius: 20, padding: 20, gap: 16 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 21 },
  close: { fontSize: 28, lineHeight: 30, paddingHorizontal: 4 },
  suggestion: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 5 },
  helper: { textAlign: 'center', fontSize: 12 },
});
