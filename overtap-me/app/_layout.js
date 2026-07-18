import { Stack } from 'expo-router';
import { useCallback, useEffect } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, TitanOne_400Regular } from '@expo-google-fonts/titan-one';
import { View } from 'react-native';
import { AlertProvider } from '../context/AlertContext';
import { LocaleProvider, useLocale } from '../context/LocaleContext';
import ErrorBoundary from '../components/ErrorBoundary';
import { initMonitoring, isMonitoringEnabled, Sentry } from '../services/Monitoring';
import { AuthService } from '../services/AuthService';

let mobileAds = null;
let AdsConsent = null;
try {
  const adMobModule = require('react-native-google-mobile-ads');
  mobileAds = adMobModule.default || adMobModule;
  AdsConsent = adMobModule.AdsConsent || null;
} catch {
  console.log('AdMob not available (Expo Go detected)');
}

// 🐛 Crash reporting — რაც შეიძლება ადრე, ყველა კომპონენტამდე
initMonitoring();

SplashScreen.preventAutoHideAsync();

function AppStack() {
  // 🌍 locale-ის შეცვლა key-ს ცვლის — მთელი ხე ხელახლა რენდერდება ახალ ენაზე
  const { locale } = useLocale();

  return (
    <View style={{ flex: 1 }} key={locale}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="join" />
        <Stack.Screen name="lobby/[id]" />
        <Stack.Screen name="game/[id]" />
        <Stack.Screen name="results/[id]" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="profile" />
      </Stack>
    </View>
  );
}

function Layout() {
  const [fontsLoaded] = useFonts({
    TitanOne_400Regular,
  });

  useEffect(() => {
    // 🔐 ანონიმური ავტორიზაციის გახურება — პირველი ეკრანი მზად რომ დახვდეს
    AuthService.getUid();

    if (!mobileAds) return;

    // 🇪🇺 UMP consent (GDPR): EEA/UK მოწყობილობებზე თანხმობის გარეშე AdMob no-fill-ს აბრუნებს.
    // ⚡ SDK init-ს არ ვაბლოკავთ consent-ის ქსელურ მოთხოვნაზე — პარალელურად ეშვება.
    if (AdsConsent) {
      AdsConsent.gatherConsent().catch(error => {
        console.log('Ads consent flow skipped:', error?.message ?? error);
      });
    }

    mobileAds()
      .initialize()
      .catch(error => {
        console.error('AdMob init error:', error);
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
      <ErrorBoundary>
        <LocaleProvider>
          <AlertProvider>
            <AppStack />
          </AlertProvider>
        </LocaleProvider>
      </ErrorBoundary>
    </View>
  );
}

// Sentry.wrap მხოლოდ მაშინ, როცა DSN ჩასმულია — თორემ ზედმეტი wrapper-ია
export default isMonitoringEnabled ? Sentry.wrap(Layout) : Layout;
