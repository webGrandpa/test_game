import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { InterstitialAd, AdEventType, TestIds } from 'react-native-google-mobile-ads';
import PremiumService from '../services/PremiumService'; 

// 🚨 FORCE TEST ID: We use TestIds.INTERSTITIAL to make sure it works 100%
const adUnitId = TestIds.INTERSTITIAL;

// Singleton Instance (Created once)
let interstitial = InterstitialAd.createForAdRequest(adUnitId, {
  requestNonPersonalizedAdsOnly: true,
});

// 🧠 GLOBAL MEMORY: Tracks status across different screens
let isGlobalAdLoaded = false;

// Setup Global Listeners immediately
interstitial.addAdEventListener(AdEventType.LOADED, () => {
  isGlobalAdLoaded = true;
  console.log("✅ AD LOADED (Global)");
});

interstitial.addAdEventListener(AdEventType.CLOSED, () => {
  isGlobalAdLoaded = false;
  // Reload immediately for the next game
  interstitial.load();
});

export function useInterstitialAd() {
  const [isPremium, setIsPremium] = useState(false);
  
  // Initialize local state with Global Memory
  const [loaded, setLoaded] = useState(isGlobalAdLoaded);

  useEffect(() => {
    const init = async () => {
      const premium = await PremiumService.isPremium();
      setIsPremium(premium);

      // If NOT premium and NOT loaded, load it now
      if (!premium && !isGlobalAdLoaded) {
        interstitial.load();
      }
    };
    init();

    // Subscribe to updates to keep local state in sync
    const unsubscribeLoaded = interstitial.addAdEventListener(AdEventType.LOADED, () => {
      setLoaded(true);
    });
    
    const unsubscribeClosed = interstitial.addAdEventListener(AdEventType.CLOSED, () => {
      setLoaded(false);
    });

    return () => {
      unsubscribeLoaded();
      unsubscribeClosed();
    };
  }, []);

  const showInterstitialAd = () => {
    if (isPremium) return;

    // Check Global Memory directly
    if (isGlobalAdLoaded) {
      interstitial.show();
    } else {
      console.log("⚠️ Ad missed the bus. Loading a new one...");
      interstitial.load(); // Try loading for next time
    }
  };

  return { showInterstitialAd, isAdLoaded: loaded };
}