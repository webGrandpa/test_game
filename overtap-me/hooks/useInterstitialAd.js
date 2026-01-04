import { useEffect, useState } from 'react';
// 👇 Real Ads Imported
import { InterstitialAd, AdEventType, TestIds } from 'react-native-google-mobile-ads';

export const useInterstitialAd = () => {
  // Use TestIds in development, Real ID in production
  const adUnitId = __DEV__ ? TestIds.INTERSTITIAL : 'ca-app-pub-1432526590927242/4195605659';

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
      ad.load();
    });

    ad.load();
    setInterstitial(ad);

    return () => {
      if (unsubscribeLoaded) unsubscribeLoaded();
      if (unsubscribeClosed) unsubscribeClosed();
    };
  }, []);

  const showInterstitialAd = () => {
    if (loaded && interstitial) {
      interstitial.show();
    } else {
      console.log("Ad not ready yet");
    }
  };

  return { showInterstitialAd };
};