import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { InterstitialAd, AdEventType, TestIds } from 'react-native-google-mobile-ads';
import PremiumService from '../services/PremiumService'; // 👈 Import the Premium Service

// 🚨 REPLACE WITH YOUR REAL AD UNIT IDS FROM ADMOB DASHBOARD (Look for the '/')
const productionID = Platform.select({
  ios: 'ca-app-pub-1432526590927242/xxxxxxxxxx', // Replace with your iOS Ad Unit ID
  android: 'ca-app-pub-1432526590927242/xxxxxxxxxx', // Replace with your Android Ad Unit ID
});

// Auto-switch to TestID in development
const adUnitId = TestIds.INTERSTITIAL;

// Create the ad instance outside the component to prevent memory leaks
let interstitial = InterstitialAd.createForAdRequest(adUnitId, {
  requestNonPersonalizedAdsOnly: true,
});

export function useInterstitialAd() {
  const [loaded, setLoaded] = useState(false);
  const [isPremium, setIsPremium] = useState(false); // 1. Track Premium Status

  useEffect(() => {
    let unsubscribeLoaded = () => {};
    let unsubscribeClosed = () => {};

    const initAd = async () => {
      // 2. Check if the user is Premium
      const premiumStatus = await PremiumService.isPremium();
      setIsPremium(premiumStatus);

      // 3. If Premium, STOP HERE. Do not load ads.
      if (premiumStatus) {
        return; 
      }

      // --- Standard Ad Logic (Only runs if NOT Premium) ---
      
      // Listen for "Loaded"
      unsubscribeLoaded = interstitial.addAdEventListener(AdEventType.LOADED, () => {
        setLoaded(true);
      });

      // Listen for "Closed" (Load next one)
      unsubscribeClosed = interstitial.addAdEventListener(AdEventType.CLOSED, () => {
        setLoaded(false);
        // Only reload if still not premium (double check)
        interstitial.load(); 
      });

      // Start loading
      interstitial.load();
    };

    initAd();

    return () => {
      unsubscribeLoaded();
      unsubscribeClosed();
    };
  }, []);

  const showInterstitialAd = () => {
    // 4. The Final Guard: If premium, never show the ad
    if (isPremium) {
      console.log("👑 User is Premium - Skipping Ad");
      return;
    }

    if (loaded) {
      interstitial.show();
    } else {
      console.log("Ad not ready yet, skipping...");
    }
  };

  return { showInterstitialAd, isAdLoaded: loaded };
}