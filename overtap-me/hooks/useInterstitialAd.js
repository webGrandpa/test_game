import { useEffect, useState } from 'react';
import { InterstitialAd, AdEventType, TestIds } from 'react-native-google-mobile-ads';

// ⚠️ IMPORTANT: We use TestIds.INTERSTITIAL for testing.
// When you release to the store, change this to your REAL ID: 'ca-app-pub-1432526590927242~2105145854'
const adUnitId = __DEV__ ? TestIds.INTERSTITIAL : 'ca-app-pub-1432526590927242~2105145854';

const interstitial = InterstitialAd.createForAdRequest(adUnitId, {
  requestNonPersonalizedAdsOnly: true,
});

export function useInterstitialAd() {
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
}