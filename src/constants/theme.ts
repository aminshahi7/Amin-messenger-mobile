import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0f172a',
    background: '#bbf7d0',
    backgroundElement: '#f0f0f3',
    backgroundSelected: '#e0e1e6',
    surface: '#ffffff',
    surfaceMuted: '#f8fafc',
    textSecondary: '#64748b',
    border: '#e2e8f0',
    primary: '#2563eb',
    primaryDark: '#1d4ed8',
    success: '#16a34a',
    danger: '#dc2626',
    messageOwn: '#eff6ff',
    messageOther: '#ffffff',
    nav: '#ffffff',
  },
  dark: {
    text: '#e2e8f0',
    background: '#0f172a',
    backgroundElement: '#212225',
    backgroundSelected: '#2e3135',
    surface: '#1e293b',
    surfaceMuted: '#334155',
    textSecondary: '#94a3b8',
    border: '#334155',
    primary: '#3b82f6',
    primaryDark: '#2563eb',
    success: '#22c55e',
    danger: '#f87171',
    messageOwn: '#172554',
    messageOther: '#1e293b',
    nav: '#1e293b',
  },
} as const;

export type ThemeName = keyof typeof Colors;
export type Palette = (typeof Colors)[ThemeName];
export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: { sans: 'system-ui', serif: 'ui-serif', rounded: 'ui-rounded', mono: 'ui-monospace' },
  default: { sans: 'normal', serif: 'serif', rounded: 'normal', mono: 'monospace' },
  web: { sans: 'var(--font-display)', serif: 'var(--font-serif)', rounded: 'var(--font-rounded)', mono: 'var(--font-mono)' },
});

export const Spacing = { half: 2, one: 4, two: 8, three: 16, four: 24, five: 32, six: 64 } as const;
export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
