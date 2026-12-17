import { usePathname, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/messenger-ui';
import { useAppTheme } from '@/context/theme-context';

const items = [
  { label: 'Contacts', icon: '♧', path: '/(app)/contacts', match: '/contacts' },
  { label: 'Home', icon: '⌂', path: '/(app)/dashboard', match: '/dashboard' },
  { label: 'Settings', icon: '⚙', path: '/(app)/settings', match: '/settings' },
] as const;

export default function BottomNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.nav, borderColor: colors.border, paddingBottom: Math.max(insets.bottom, 8) }]}>
      {items.map((item) => {
        const active = pathname.includes(item.match);
        return (
          <Pressable
            key={item.label}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => router.replace(item.path)}
            style={[styles.item, active ? { backgroundColor: colors.surfaceMuted } : null]}>
            <AppText style={[styles.icon, { color: active ? colors.text : colors.textSecondary }]}>{item.icon}</AppText>
            <AppText style={[styles.label, { color: active ? colors.text : colors.textSecondary }]} bold={active}>{item.label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', paddingTop: 8, paddingHorizontal: 10, borderTopWidth: 1, gap: 8 },
  item: { flex: 1, minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 1 },
  icon: { fontSize: 20, lineHeight: 22 },
  label: { fontSize: 11 },
});
