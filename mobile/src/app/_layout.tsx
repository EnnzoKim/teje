import { ThemeProvider as CdsThemeProvider } from '@coinbase/cds-mobile/system/ThemeProvider';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { tejeTheme } from '@/constants/theme';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

export default function RootLayout() {
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [iconsLoaded, iconsError] = useFonts({
    CoinbaseIcons: require('@coinbase/cds-icons/fonts/native/CoinbaseIcons.ttf'),
  });

  if (!iconsLoaded && !iconsError) {
    return null;
  }

  return (
    <KeyboardProvider>
      <QueryClientProvider client={queryClient}>
        <CdsThemeProvider theme={tejeTheme} activeColorScheme={colorScheme}>
          <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <AnimatedSplashOverlay />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="add-position" />
              <Stack.Screen name="position/[id]/index" />
              <Stack.Screen name="position/[id]/thesis" />
            </Stack>
          </ThemeProvider>
        </CdsThemeProvider>
      </QueryClientProvider>
    </KeyboardProvider>
  );
}
