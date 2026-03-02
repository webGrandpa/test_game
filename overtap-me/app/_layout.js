import { Stack } from 'expo-router';
import { useCallback } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, TitanOne_400Regular } from '@expo-google-fonts/titan-one'; // 👈 Import Font
import { View } from 'react-native';
import { AlertProvider } from '../context/AlertContext';

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const [fontsLoaded] = useFonts({
    TitanOne_400Regular,
  });

  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <View style={{ flex: 1 }} onLayout={onLayoutRootView}>
      <AlertProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="create" />
          <Stack.Screen name="join" />
          <Stack.Screen name="lobby/[id]" />
          <Stack.Screen name="game/[id]" />
          <Stack.Screen name="results/[id]" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="profile" />
        </Stack>
      </AlertProvider>
    </View>
  );
}