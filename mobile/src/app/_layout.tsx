import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="add-position" />
          <Stack.Screen name="position/[id]" />
          <Stack.Screen name="event/[id]" />
          <Stack.Screen name="add-record" />
          <Stack.Screen name="edit-position" />
          <Stack.Screen name="edit-assumption" />
          <Stack.Screen name="ask" />
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
