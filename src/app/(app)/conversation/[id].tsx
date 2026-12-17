import { Client, type IMessage } from '@stomp/stompjs';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Avatar, AppText, LoadingState, Notice } from '@/components/messenger-ui';
import { WEB_ORIGIN, WS_URL } from '@/constants/api';
import { useAppTheme } from '@/context/theme-context';
import { apiFetch, getStoredToken, responseError } from '@/lib/api';
import type { ChatMessage, Conversation, Profile } from '@/types/messenger';

function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]) {
  const messages = new Map(current.map((message) => [message.id, message]));
  incoming.forEach((message) => messages.set(message.id, message));
  return [...messages.values()].sort(
    (first, second) => new Date(first.createdAt).getTime() - new Date(second.createdAt).getTime() || first.id - second.id,
  );
}

export default function ConversationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const conversationId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { colors } = useAppTheme();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentUserEmail, setCurrentUserEmail] = useState('');
  const [currentUserPicture, setCurrentUserPicture] = useState<string | null>(null);
  const [contact, setContact] = useState<Conversation | null>(null);
  const [content, setContent] = useState('');
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const clientRef = useRef<Client | null>(null);
  const currentUserEmailRef = useRef('');
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (!conversationId) return;
    let active = true;

    const markMessagesRead = async () => {
      const response = await apiFetch(`/chat/conversations/${conversationId}/read`, { method: 'POST' });
      if (!response.ok) throw new Error(await responseError(response, 'Could not update read messages'));
      const readMessages = (await response.json()) as ChatMessage[];
      if (active) setMessages((current) => mergeMessages(current, readMessages));
    };

    const loadConversation = async () => {
      try {
        const [historyResponse, profileResponse, conversationsResponse] = await Promise.all([
          apiFetch(`/chat/conversations/${conversationId}/messages`),
          apiFetch('/dashboard'),
          apiFetch('/chat/conversations'),
        ]);
        if (!historyResponse.ok) throw new Error(await responseError(historyResponse, 'Could not load messages'));
        if (!profileResponse.ok) throw new Error(await responseError(profileResponse, 'Could not load your profile'));
        if (!conversationsResponse.ok) throw new Error(await responseError(conversationsResponse, 'Could not load chat status'));
        const [history, profile, conversations] = await Promise.all([
          historyResponse.json() as Promise<ChatMessage[]>,
          profileResponse.json() as Promise<Profile>,
          conversationsResponse.json() as Promise<Conversation[]>,
        ]);
        if (!active) return;
        const selectedConversation = conversations.find((item) => item.id === Number(conversationId));
        if (!selectedConversation) throw new Error('Chat not found.');
        currentUserEmailRef.current = profile.email;
        setCurrentUserEmail(profile.email);
        setCurrentUserPicture(profile.profilePictureUrl);
        setContact(selectedConversation);
        setMessages((current) => mergeMessages(current, history));
        setLoading(false);
        try {
          await markMessagesRead();
        } catch (readError) {
          if (active) setError(readError instanceof Error ? readError.message : 'Could not update read messages.');
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load the chat.');
          setLoading(false);
        }
      }
    };

    const client = new Client({
      webSocketFactory: async () => {
        const token = await getStoredToken();
        if (!token) throw new Error('Your session has expired. Please sign in again.');
        const NativeWebSocket = WebSocket as typeof WebSocket & {
          new (uri: string, protocols: string[], options: { headers: Record<string, string> }): WebSocket;
        };
        return new NativeWebSocket(WS_URL, [], {
          headers: {
            Cookie: `token=${token}`,
            Origin: WEB_ORIGIN,
          },
        });
      },
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        if (!active) return;
        setConnected(true);
        setError('');
        client.subscribe(`/topic/conversations/${conversationId}`, (frame: IMessage) => {
          try {
            const incoming = JSON.parse(frame.body) as ChatMessage;
            if (!active) return;
            setMessages((current) => mergeMessages(current, [incoming]));
            if (currentUserEmailRef.current && incoming.senderEmail !== currentUserEmailRef.current && !incoming.readAt) {
              void markMessagesRead().catch((readError: unknown) => {
                if (active) setError(readError instanceof Error ? readError.message : 'Could not update read messages.');
              });
            }
          } catch (parseError) {
            console.error('Could not read incoming chat message:', parseError);
            if (active) setError('Could not read an incoming message.');
          }
        });
      },
      onDisconnect: () => {
        if (active) setConnected(false);
      },
      onWebSocketClose: () => {
        if (active) setConnected(false);
      },
      onWebSocketError: (socketError) => {
        console.error('Chat WebSocket error:', socketError);
        if (active) {
          setConnected(false);
          setError('Chat connection failed. Retrying…');
        }
      },
      onStompError: (frame) => {
        console.error('Chat STOMP error:', frame.headers.message);
        if (active) {
          setConnected(false);
          setError(frame.headers.message || 'The chat server rejected the connection.');
        }
      },
    });

    clientRef.current = client;
    void loadConversation();
    void client.activate();

    return () => {
      active = false;
      clientRef.current = null;
      void client.deactivate();
    };
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId) return;
    let active = true;
    const refreshContactStatus = async () => {
      try {
        const response = await apiFetch('/chat/conversations');
        if (!response.ok) throw new Error(await responseError(response, 'Could not load online status'));
        const conversations = (await response.json()) as Conversation[];
        const selectedConversation = conversations.find((item) => item.id === Number(conversationId));
        if (!selectedConversation) throw new Error('Chat not found.');
        if (active) setContact(selectedConversation);
      } catch (statusError) {
        if (active) setError(statusError instanceof Error ? statusError.message : 'Could not load online status.');
      }
    };
    const interval = setInterval(() => void refreshContactStatus(), 15000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [conversationId]);

  const sendMessage = () => {
    const trimmed = content.trim();
    const client = clientRef.current;
    if (!trimmed || trimmed.length > 10000 || !client?.connected) return;
    client.publish({
      destination: `/app/chat/${conversationId}`,
      body: JSON.stringify({ content: trimmed }),
    });
    setContent('');
    setError('');
  };

  return (
    <KeyboardAvoidingView style={[styles.screen, { backgroundColor: colors.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.chatHeader, { borderColor: colors.border }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to chats" onPress={() => router.back()} style={styles.back}>
          <AppText style={{ color: colors.primary, fontSize: 24 }}>‹</AppText>
        </Pressable>
        <Avatar name={contact?.contactFirstName ?? 'Chat'} uri={contact?.contactProfilePictureUrl} size={42} />
        <View style={styles.contactText}>
          <AppText bold style={styles.contactName} numberOfLines={1}>{contact?.contactFirstName ?? 'Chat'}</AppText>
          <AppText muted style={styles.status}>{contact ? contact.contactOnline ? 'Online' : 'Offline' : 'Loading status…'}</AppText>
        </View>
        <View style={[styles.connectionDot, { backgroundColor: connected ? colors.success : colors.textSecondary }]} />
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.messages}
        contentContainerStyle={styles.messageList}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
        {!loading && messages.length === 0 ? <AppText muted style={styles.empty}>No messages yet. Send the first one.</AppText> : null}
        {messages.map((message) => {
          const own = message.senderEmail === currentUserEmail;
          return (
            <View key={message.id} style={[styles.messageRow, own ? styles.ownRow : null]}>
              {!own ? <Avatar name={message.senderFirstName} uri={message.senderProfilePictureUrl} size={30} /> : null}
              <View style={[styles.bubble, { backgroundColor: own ? colors.messageOwn : colors.messageOther, borderColor: colors.border }, own ? styles.ownBubble : null]}>
                <AppText muted style={styles.messageMeta}>
                  {own ? 'You' : message.senderFirstName} · {new Date(message.createdAt).toLocaleString()}
                  {own ? <AppText style={{ color: message.readAt ? colors.primary : colors.textSecondary }}>  {message.readAt ? '✓✓' : '✓'}</AppText> : null}
                </AppText>
                <AppText style={styles.messageText}>{message.content}</AppText>
              </View>
              {own ? <Avatar name="You" uri={currentUserPicture} size={30} /> : null}
            </View>
          );
        })}
      </ScrollView>

      {loading ? <LoadingState label="Loading conversation…" /> : null}
      {error ? <Notice error>{error}</Notice> : !connected ? <AppText muted style={styles.reconnecting}>Connecting to chat…</AppText> : null}
      <View style={[styles.composer, { borderColor: colors.border }]}>
        <TextInput
          accessibilityLabel="Message"
          value={content}
          onChangeText={setContent}
          maxLength={10000}
          placeholder="Write a message…"
          placeholderTextColor={colors.textSecondary}
          multiline
          style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
          onSubmitEditing={sendMessage}
          blurOnSubmit={false}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send message"
          accessibilityState={{ disabled: !connected || !content.trim() }}
          disabled={!connected || !content.trim()}
          onPress={sendMessage}
          style={[styles.send, { backgroundColor: colors.primary }, (!connected || !content.trim()) ? styles.sendDisabled : null]}>
          <AppText style={styles.sendText}>↑</AppText>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 14 },
  chatHeader: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, paddingVertical: 8 },
  back: { width: 24, alignItems: 'flex-start' },
  contactText: { flex: 1 },
  contactName: { fontSize: 16 },
  status: { fontSize: 12, marginTop: 2 },
  connectionDot: { width: 8, height: 8, borderRadius: 4, marginHorizontal: 4 },
  messages: { flex: 1 },
  messageList: { gap: 12, paddingVertical: 14 },
  empty: { textAlign: 'center', paddingVertical: 24 },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 7 },
  ownRow: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '80%', borderWidth: 1, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 9 },
  ownBubble: { borderBottomRightRadius: 5 },
  messageMeta: { fontSize: 10, marginBottom: 5 },
  messageText: { fontSize: 15, lineHeight: 21 },
  reconnecting: { textAlign: 'center', fontSize: 12, paddingVertical: 5 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, borderTopWidth: 1, paddingTop: 10, paddingBottom: 8 },
  input: { flex: 1, maxHeight: 110, minHeight: 46, borderWidth: 1, borderRadius: 14, paddingHorizontal: 13, paddingTop: 12, paddingBottom: 10, fontSize: 15 },
  send: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sendDisabled: { opacity: 0.5 },
  sendText: { fontSize: 23, lineHeight: 26, color: '#ffffff', fontWeight: '700' },
});
