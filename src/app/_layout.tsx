import { InstrumentSerif_400Regular } from '@expo-google-fonts/instrument-serif';
import { ReenieBeanie_400Regular } from '@expo-google-fonts/reenie-beanie';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StyleSheet, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { useSession } from '@/hooks/use-session';
import { queryClient } from '@/lib/query-client';

import LoginScreen from './login';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded] = useFonts({
    InstrumentSerif_400Regular,
    ReenieBeanie_400Regular,
    'Satoshi-Regular': require('../../assets/fonts/Satoshi-Regular.otf'),
    'Satoshi-Bold': require('../../assets/fonts/Satoshi-Bold.otf'),
    'Satoshi-Medium': require('../../assets/fonts/Satoshi-Medium.otf'),
  });
  const { session, isLoading: sessionLoading } = useSession();

  if (!fontsLoaded || sessionLoading) {
    return null;
  }

  return (
    // Gesture root: needed for swipe actions (item rows in the logging flow).
    <GestureHandlerRootView style={styles.root}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <AnimatedSplashOverlay />
          {session ? (
            // Tabs (Library/Feed/Search/Events/Profile) live in the (tabs) group; screens
            // pushed from here (log-outfit, outfit/[id], …) cover the tab bar.
            <Stack screenOptions={{ headerShown: false }}>
              {/* A piece's tag rises over a blur of the screen it came from. */}
              <Stack.Screen name="item/[id]" options={{ presentation: 'transparentModal', animation: 'fade' }} />
            </Stack>
          ) : (
            <LoginScreen />
          )}
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
