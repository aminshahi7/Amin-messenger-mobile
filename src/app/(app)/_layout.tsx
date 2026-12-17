import { Redirect, Slot } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import AppHeader from '@/components/app-header';
import BottomNavigation from '@/components/bottom-navigation';
import { useAuth } from '@/context/auth-context';
import { useAppTheme } from '@/context/theme-context';

export default function AppLayout() {
  const { isAuthenticated } = useAuth();
  const { colors } = useAppTheme();

  if (!isAuthenticated) return <Redirect href="/(auth)/login" />;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
      <AppHeader />
      <Slot />
      <BottomNavigation />
    </SafeAreaView>
  );
}
