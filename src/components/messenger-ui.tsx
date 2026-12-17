import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { TextInputProps, ViewStyle } from 'react-native';

import { useAppTheme } from '@/context/theme-context';

export function AppText({
  children,
  style,
  muted = false,
  bold = false,
  numberOfLines,
}: {
  children: React.ReactNode;
  style?: object;
  muted?: boolean;
  bold?: boolean;
  numberOfLines?: number;
}) {
  const { colors } = useAppTheme();
  return (
    <Text numberOfLines={numberOfLines} style={[{ color: muted ? colors.textSecondary : colors.text, fontWeight: bold ? '700' : '400' }, style]}>
      {children}
    </Text>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const { colors } = useAppTheme();
  return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>{children}</View>;
}

export function ActionButton({
  title,
  onPress,
  disabled = false,
  secondary = false,
  loading = false,
  style,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: secondary ? colors.surfaceMuted : colors.primary, borderColor: secondary ? colors.border : colors.primary },
        pressed && !disabled ? styles.pressed : null,
        disabled ? styles.disabled : null,
        style,
      ]}>
      {loading ? <ActivityIndicator color={secondary ? colors.primary : '#ffffff'} /> : (
        <Text style={{ color: secondary ? colors.text : '#ffffff', fontWeight: '700', fontSize: 15 }}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  error,
  inputStyle,
  ...props
}: TextInputProps & { label: string; error?: string; inputStyle?: object }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.field}>
      <AppText style={styles.label} bold>{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textSecondary}
        style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }, inputStyle]}
        {...props}
      />
      {error ? <AppText style={styles.error}>{error}</AppText> : null}
    </View>
  );
}

export function Avatar({
  name,
  uri,
  size = 44,
}: {
  name: string;
  uri?: string | null;
  size?: number;
}) {
  const { colors } = useAppTheme();
  const [failedUri, setFailedUri] = useState<string | null>(null);
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.messageOwn }]}>
      {uri && failedUri !== uri ? <Image source={{ uri }} onError={() => setFailedUri(uri)} style={{ width: size, height: size, borderRadius: size / 2 }} /> : (
        <Text style={{ color: colors.primary, fontWeight: '700', fontSize: Math.max(14, size * 0.4) }}>
          {name.trim().charAt(0).toUpperCase() || '?'}
        </Text>
      )}
    </View>
  );
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={colors.primary} />
      <AppText muted style={styles.loadingText}>{label}</AppText>
    </View>
  );
}

export function Notice({ children, error = false }: { children: React.ReactNode; error?: boolean }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.notice, { backgroundColor: error ? '#fef2f2' : '#eff6ff' }]}>
      <Text style={{ color: error ? colors.danger : colors.primaryDark, fontSize: 14 }}>{children}</Text>
    </View>
  );
}

export function ScreenTitle({ eyebrow, title, detail }: { eyebrow?: string; title: string; detail?: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.screenTitle}>
      {eyebrow ? <Text style={{ color: colors.primary, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', fontSize: 12 }}>{eyebrow}</Text> : null}
      <AppText style={styles.heading} bold>{title}</AppText>
      {detail ? <AppText muted style={styles.detail}>{detail}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 20, padding: 18, shadowColor: '#0f172a', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  button: { minHeight: 48, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.55 },
  field: { gap: 7 },
  label: { fontSize: 14 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 15 },
  error: { color: '#dc2626', fontSize: 13 },
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  loading: { flex: 1, minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 14 },
  notice: { padding: 12, borderRadius: 12 },
  screenTitle: { gap: 6, marginBottom: 18 },
  heading: { fontSize: 28, letterSpacing: -0.5 },
  detail: { fontSize: 14, lineHeight: 20 },
});
