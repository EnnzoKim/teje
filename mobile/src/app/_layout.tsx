import { ThemeProvider as CdsThemeProvider } from '@coinbase/cds-mobile/system/ThemeProvider';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { tejeTheme } from '@/constants/theme';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

export default function TabLayout() {
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [iconsLoaded, iconsError] = useFonts({
    CoinbaseIcons: require('@coinbase/cds-icons/fonts/native/CoinbaseIcons.ttf'),
  });

  if (!iconsLoaded && !iconsError) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <CdsThemeProvider theme={tejeTheme} activeColorScheme={colorScheme}>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <AnimatedSplashOverlay />
          <AppTabs />
        </ThemeProvider>
      </CdsThemeProvider>
    </QueryClientProvider>
  );
}
