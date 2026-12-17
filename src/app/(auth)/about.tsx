import { Link, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ActionButton, AppText, Card } from '@/components/messenger-ui';
import { useAppTheme } from '@/context/theme-context';

const features = [
  { number: '01', title: 'Your people, within reach', description: 'Find your contacts and open a conversation without getting in the way of what matters: catching up.' },
  { number: '02', title: 'Conversations that keep flowing', description: 'Pick up where you left off, see when a contact is online, and keep track of the latest messages.' },
  { number: '03', title: 'A look that feels like yours', description: 'Choose light or dark mode and make the messenger comfortable to use, day or night.' },
];

export default function AboutScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <View style={[styles.badge, { backgroundColor: colors.surface }]}><AppText bold style={{ color: colors.primary }}>●  A little more connected</AppText></View>
        <AppText bold style={styles.title}>Good conversations deserve a space of their own.</AppText>
        <AppText muted style={styles.description}>Amin Messenger brings your contacts and conversations together in one simple place. Find your people, say hello, and pick up where you left off.</AppText>
        <ActionButton title="Get started" onPress={() => router.push('/(auth)/signup')} />
      </View>

      <Card style={styles.preview}>
        <View style={styles.previewHeading}>
          <View style={[styles.avatar, { backgroundColor: colors.messageOwn }]}><AppText bold style={{ color: colors.primary }}>A</AppText></View>
          <View style={{ flex: 1 }}><AppText bold>Your chats</AppText><AppText muted style={styles.small}>Good to see you again</AppText></View>
          <AppText style={{ color: colors.success }} bold>Online</AppText>
        </View>
        <View style={styles.bubble}><AppText>Hey! How have you been?</AppText></View>
        <View style={[styles.bubble, styles.ownBubble, { backgroundColor: colors.primaryDark }]}><AppText style={{ color: '#ffffff' }}>Great, thanks! It’s nice to catch up.</AppText></View>
        <View style={styles.bubble}><AppText>Likewise. Talk soon?</AppText></View>
      </Card>

      <View style={styles.featureSection}>
        <AppText bold style={styles.sectionTitle}>The essentials, thoughtfully brought together.</AppText>
        {features.map((feature) => (
          <Card key={feature.number} style={styles.feature}>
            <AppText style={{ color: colors.primary, fontWeight: '700' }}>{feature.number}</AppText>
            <AppText bold style={styles.featureTitle}>{feature.title}</AppText>
            <AppText muted style={styles.small}>{feature.description}</AppText>
          </Card>
        ))}
      </View>
      <View style={styles.footer}><AppText muted>Start with a hello</AppText><Link href="/(auth)/login" style={{ color: colors.primary, fontWeight: '700' }}>Log in to Amin Messenger</Link></View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 36, gap: 24 },
  hero: { gap: 14, paddingTop: 20 },
  badge: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 14, paddingVertical: 9 },
  title: { fontSize: 34, lineHeight: 40, letterSpacing: -0.5 },
  description: { fontSize: 16, lineHeight: 25 },
  preview: { gap: 14, padding: 18 },
  previewHeading: { flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, paddingBottom: 14 },
  avatar: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  small: { fontSize: 13, lineHeight: 20 },
  bubble: { alignSelf: 'flex-start', maxWidth: '84%', borderRadius: 18, backgroundColor: '#f1f5f9', padding: 12 },
  ownBubble: { alignSelf: 'flex-end' },
  featureSection: { gap: 12 },
  sectionTitle: { fontSize: 23, lineHeight: 29, marginBottom: 4 },
  feature: { gap: 8 },
  featureTitle: { fontSize: 17 },
  footer: { alignItems: 'center', gap: 12, paddingVertical: 16 },
});
