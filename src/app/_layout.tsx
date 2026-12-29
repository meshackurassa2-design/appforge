import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { AnimatedSplash } from '@/components/animated-splash';
import { AppForgeProvider } from '@/context/appforge-context';

SplashScreen.preventAutoHideAsync();

const AppForgeTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: '#3b82f6',
    background: '#09090b',
    card: '#111114',
    text: '#f4f4f5',
    border: 'rgba(255,255,255,0.08)',
    notification: '#ff4530',
  },
};

export default function RootLayout() {
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <AppForgeProvider>
      <ThemeProvider value={AppForgeTheme}>
        <StatusBar style="light" />
        <View style={{ flex: 1, backgroundColor: '#0a0a0c' }}>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: '#000000' },
            }}>
            <Stack.Screen name="index" />
            <Stack.Screen
              name="chat/[id]"
              options={{ animation: 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="studio/[id]"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="settings"
              options={{
                presentation: 'modal',
                headerShown: false,
                contentStyle: { backgroundColor: '#1c1c1e' },
              }}
            />
          </Stack>

          {!splashDone && <AnimatedSplash onFinish={() => setSplashDone(true)} />}
        </View>
      </ThemeProvider>
    </AppForgeProvider>
  );
}
