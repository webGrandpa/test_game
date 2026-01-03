import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { InterstitialAd, AdEventType, TestIds } from 'react-native-google-mobile-ads';

// 🚨 REPLACE WITH YOUR REAL AD UNIT IDS FROM ADMOB DASHBOARD (Look for the '/')
// Note: These must be "Ad Unit IDs" (containing '/'), NOT "App IDs" (containing '~').
const productionID = Platform.select({
  ios: 'ca-app-pub-1432526590927242/xxxxxxxxxx', // Replace with your iOS Ad Unit ID
  android: 'ca-app-pub-1432526590927242/xxxxxxxxxx', // Replace with your Android Ad Unit ID
});

// Auto-switch to TestID in development
const adUnitId = __DEV__ ? TestIds.INTERSTITIAL : productionID;

// Create the ad instance outside the component to prevent memory leaks
let interstitial = InterstitialAd.createForAdRequest(adUnitId, {
  requestNonPersonalizedAdsOnly: true,
});

export function useInterstitialAd() {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // 1. Listen for "Loaded" event
    const unsubscribeLoaded = interstitial.addAdEventListener(AdEventType.LOADED, () => {
      setLoaded(true);
    });

    // 2. Listen for "Closed" event (Load the NEXT ad immediately after closing)
    const unsubscribeClosed = interstitial.addAdEventListener(AdEventType.CLOSED, () => {
      setLoaded(false);
      interstitial.load();
    });

    // 3. Start loading the first ad
    interstitial.load();

    return () => {
      unsubscribeLoaded();
      unsubscribeClosed();
    };
  }, []);

  const showInterstitialAd = () => {
    if (loaded) {
      interstitial.show();
    } else {
      console.log("Ad not ready yet, skipping...");
    }
  };

  return { showInterstitialAd, isAdLoaded: loaded };
}