import { useEffect, useState } from 'react';
import { AdConfig } from '../services/AdConfig';
// [PURCHASES DISABLED]
// import PremiumService from '../services/PremiumService';

let InterstitialAd = null;
let AdEventType = null;

try {
  const mobileAds = require('react-native-google-mobile-ads');
  InterstitialAd = mobileAds.InterstitialAd;
  AdEventType = mobileAds.AdEventType;
} catch (error) {
  console.log('AdMob not available (Expo Go detected)');
}

export const useInterstitialAd = () => {
  // If ads are not loaded (e.g. Expo Go), return a dummy function
  if (!InterstitialAd) {
    return { showInterstitialAd: () => console.log('AdMob missing: Skipping interstitial') };
  }

  const adUnitId = AdConfig.INTERSTITIAL_ID;

  const [loaded, setLoaded] = useState(false);
  const [interstitial, setInterstitial] = useState(null);

  useEffect(() => {
    const ad = InterstitialAd.createForAdRequest(adUnitId, {
      requestNonPersonalizedAdsOnly: true,
    });

    const unsubscribeLoaded = ad.addAdEventListener(AdEventType.LOADED, () => {
      setLoaded(true);
    });
    
    const unsubscribeClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
      setLoaded(false);
      ad.load(); // Load next one
    });

    ad.load();
    setInterstitial(ad);

    return () => {
      unsubscribeLoaded();
      unsubscribeClosed();
    };
  }, []);

  const showInterstitialAd = async () => {
    // [PURCHASES DISABLED] — ads always show
    // const premium = await PremiumService.isPremium();
    // if (premium) return;

    if (loaded && interstitial) {
      interstitial.show();
    } else {
      console.log("Ad not loaded yet");
    }
  };

  return { showInterstitialAd };
};