import { Stack } from 'expo-router';
import { useCallback, useEffect } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, TitanOne_400Regular } from '@expo-google-fonts/titan-one';
import { View } from 'react-native';
import { AlertProvider } from '../context/AlertContext';

let mobileAds = null;
let AdsConsent = null;
try {
  const adMobModule = require('react-native-google-mobile-ads');
  mobileAds = adMobModule.default || adMobModule;
  AdsConsent = adMobModule.AdsConsent || null;
} catch (error) {
  console.log('AdMob not available (Expo Go detected)');
}

SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const [fontsLoaded] = useFonts({
    TitanOne_400Regular,
  });

  useEffect(() => {
    if (!mobileAds) return;

    // 🇪🇺 UMP consent (GDPR): EEA/UK მოწყობილობებზე თანხმობის გარეშე AdMob no-fill-ს აბრუნებს.
    // gatherConsent ფორმას მხოლოდ მაშინ აჩვენებს, როცა საჭიროა; დანარჩენ რეგიონებში გამჭვირვალედ გაივლის.
    // ⚡ SDK init-ს არ ვაბლოკავთ consent-ის ქსელურ მოთხოვნაზე — პარალელურად ეშვება,
    // რომ პირველი ბანერი/interstitial არ დაგვიანდეს.
    if (AdsConsent) {
      AdsConsent.gatherConsent().catch(error => {
        console.log('Ads consent flow skipped:', error?.message ?? error);
      });
    }

    mobileAds()
      .initialize()
      .then(adapterStatuses => {
        console.log('AdMob წარმატებით ჩაირთო!', adapterStatuses);
      })
      .catch(error => {
        console.error('AdMob-ის ჩართვის ერორი:', error);
      });
  }, []);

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