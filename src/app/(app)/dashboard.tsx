import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { Avatar, AppText, Card, LoadingState, Notice, ScreenTitle } from '@/components/messenger-ui';
import { useAppTheme } from '@/context/theme-context';
import { apiFetch, responseError } from '@/lib/api';
import type { Conversation } from '@/types/messenger';

function formatTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
}

export default function DashboardScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadConversations = useCallback(async () => {
    try {
      const response = await apiFetch('/chat/conversations');
      if (response.status === 401) {
        setError('Your session has expired. Please sign in again.');
        return;
      }
      if (!response.ok) throw new Error(await responseError(response, 'Chats could not be loaded'));
      setConversations((await response.json()) as Conversation[]);
      setError('');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Chats could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadConversations();
    const timer = setInterval(() => void loadConversations(), 15000);
    return () => clearInterval(timer);
  }, [loadConversations]));

  const renderConversation = ({ item }: { item: Conversation }) => (
    <Pressable onPress={() => router.push(`/(app)/conversation/${item.id}`)} style={({ pressed }) => pressed ? styles.pressed : null}>
      <Card style={styles.chatCard}>
        <Avatar name={item.contactFirstName} uri={item.contactProfilePictureUrl} size={50} />
        <View style={styles.chatContent}>
          <View style={styles.chatTop}>
            <AppText bold numberOfLines={1} style={styles.name}>{item.contactFirstName}</AppText>
            {item.lastMessageCreatedAt ? <AppText muted style={styles.time}>{formatTime(item.lastMessageCreatedAt)}</AppText> : null}
          </View>
          <View style={styles.previewRow}>
            <AppText
              numberOfLines={1}
              muted={!item.lastMessageFromContact}
              bold={item.lastMessageFromContact}
              style={styles.preview}>
              {item.lastMessageContent ?? 'No messages yet'}
            </AppText>
            {item.lastMessageContent && !item.lastMessageFromContact ? (
              <AppText style={{ color: item.lastMessageReadAt ? colors.primary : colors.textSecondary }}>✓✓</AppText>
            ) : null}
            {item.unreadCount > 0 ? (
              <View style={[styles.unread, { backgroundColor: colors.primary }]}><AppText style={styles.unreadText} bold>{item.unreadCount}</AppText></View>
            ) : null}
          </View>
          <View style={styles.statusRow}>
            <View style={[styles.dot, { backgroundColor: item.contactOnline ? colors.success : colors.textSecondary }]} />
            <AppText muted style={styles.status}>{item.contactOnline ? 'Online' : 'Offline'}</AppText>
          </View>
        </View>
      </Card>
    </Pressable>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <FlatList
        data={conversations}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderConversation}
        contentContainerStyle={styles.list}
        ListHeaderComponent={<ScreenTitle eyebrow="Messages" title="Your chats" detail="Pick up where you left off." />}
        ListEmptyComponent={loading || !error ? (loading ? <LoadingState label="Loading your chats…" /> : <AppText muted style={styles.empty}>No chats yet. Search for a contact above to start a conversation.</AppText>) : undefined}
        ListFooterComponent={error ? <Notice error>{error}</Notice> : undefined}
        refreshing={loading}
        onRefresh={() => {
          setLoading(true);
          void loadConversations();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { padding: 16, paddingBottom: 24, gap: 12 },
  chatCard: { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 13, borderRadius: 16 },
  chatContent: { flex: 1, gap: 5 },
  chatTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1, fontSize: 15 },
  time: { fontSize: 10, maxWidth: 110 },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  preview: { flex: 1, fontSize: 13 },
  unread: { minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  unreadText: { color: '#ffffff', fontSize: 11 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  status: { fontSize: 11 },
  empty: { textAlign: 'center', lineHeight: 21, paddingHorizontal: 18, paddingVertical: 36 },
  pressed: { opacity: 0.75 },
});
