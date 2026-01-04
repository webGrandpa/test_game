import { useEffect, useState } from 'react';
// import { InterstitialAd, AdEventType, TestIds } from 'react-native-google-mobile-ads';

export const useInterstitialAd = () => {
  // 🛑 MOCK VERSION FOR EXPO GO TESTING
  const showInterstitialAd = () => {
    console.log("📺 [MOCK AD] Interstitial would show here!");
  };

  return { showInterstitialAd };

  /* // 👇 REAL CODE (Uncomment before building)
  const adUnitId = __DEV__ ? TestIds.INTERSTITIAL : 'ca-app-pub-xxxxxxxx/xxxxxxx';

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

  const showInterstitialAd = () => {
    if (loaded && interstitial) {
      interstitial.show();
    }
  };

  return { showInterstitialAd };
  */
};