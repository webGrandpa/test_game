import { useEffect, useState } from 'react';
<<<<<<< HEAD
import { InterstitialAd, AdEventType, TestIds } from 'react-native-google-mobile-ads';

// ⚠️ IMPORTANT: We use TestIds.INTERSTITIAL for testing.
// When you release to the store, change this to your REAL ID: 'ca-app-pub-1432526590927242~2105145854'
const adUnitId = __DEV__ ? TestIds.INTERSTITIAL : 'ca-app-pub-1432526590927242~2105145854';

const interstitial = InterstitialAd.createForAdRequest(adUnitId, {
=======
import { Platform } from 'react-native';
import { InterstitialAd, AdEventType, TestIds } from 'react-native-google-mobile-ads';

// 🚨 REPLACE WITH YOUR REAL IDS FROM ADMOB DASHBOARD
const productionID = Platform.select({
  ios: 'ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx',
  android: 'ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx',
});

const adUnitId = __DEV__ ? TestIds.INTERSTITIAL : productionID;

// Create the ad instance outside the component to prevent memory leaks
let interstitial = InterstitialAd.createForAdRequest(adUnitId, {
>>>>>>> v1.0
  requestNonPersonalizedAdsOnly: true,
});

export function useInterstitialAd() {
<<<<<<< HEAD
  const [isAdLoaded, setIsAdLoaded] = useState(false);

  useEffect(() => {
    const unsubscribe = interstitial.addAdEventListener(AdEventType.LOADED, () => {
      setIsAdLoaded(true);
    });

    // Start loading the ad immediately
    interstitial.load();

    return unsubscribe;
  }, []);

  const showInterstitialAd = () => {
    if (isAdLoaded) {
      interstitial.show();
      setIsAdLoaded(false); // Reset load state
      interstitial.load();  // Load the next one
    } else {
      console.log('Ad not loaded yet');
    }
  };

  return { showInterstitialAd, isAdLoaded };
=======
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
>>>>>>> v1.0
}