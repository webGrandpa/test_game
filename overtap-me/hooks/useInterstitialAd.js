import { useCallback, useEffect, useRef } from 'react';
import { AdConfig, isAdUnitConfigured } from '../services/AdConfig';

let InterstitialAd = null;
let AdEventType = null;

try {
  const mobileAds = require('react-native-google-mobile-ads');
  InterstitialAd = mobileAds.InterstitialAd;
  AdEventType = mobileAds.AdEventType;
} catch (error) {
  console.log('AdMob not available (Expo Go detected)');
}

// showInterstitialAd(onDone):
//  - თუ რეკლამა ჩატვირთულია → აჩვენებს და onDone-ს იძახებს დახურვისას (CLOSED)
//  - თუ არა (Expo Go, iOS placeholder, ჯერ იტვირთება) → onDone-ს მაშინვე იძახებს
// ასე ნავიგაცია აღარ ითიშება ფიქსირებული setTimeout-ით რეკლამის გამოჩენამდე.
export const useInterstitialAd = () => {
  const adUnitId = AdConfig.INTERSTITIAL_ID;
  const adAvailable = !!InterstitialAd && isAdUnitConfigured(adUnitId);

  // 🛡️ state-ის მაგივრად ref: showInterstitialAd ხშირად ძველი რენდერის closure-იდან იძახება
  // (მაგ. თამაშის თაიმერიდან) — state იქ გაყინული false დარჩებოდა და რეკლამა ვერასდროს გამოჩნდებოდა
  const loadedRef = useRef(false);
  const adRef = useRef(null);
  const onDoneRef = useRef(null);

  // callback-ის ერთჯერადი გამოძახება (CLOSED-ზეც და show()-ის ერორზეც ერთი და იგივე გზა)
  const fireOnDone = () => {
    const cb = onDoneRef.current;
    onDoneRef.current = null;
    if (cb) cb();
  };

  useEffect(() => {
    if (!adAvailable) return;

    let isMounted = true;
    let unsubscribeLoaded = null;
    let unsubscribeClosed = null;
    let unsubscribeError = null;

    const loadAd = () => {
      const ad = InterstitialAd.createForAdRequest(adUnitId, {});
      adRef.current = ad;

      unsubscribeLoaded = ad.addAdEventListener(AdEventType.LOADED, () => {
        loadedRef.current = true;
        console.log('Ad Loaded successfully!');
      });

      unsubscribeClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
        loadedRef.current = false;
        console.log('Ad closed, loading next ad...');
        // ვატყობინებთ გამომძახებელს, რომ განაგრძოს (მაგ. ნავიგაცია)
        fireOnDone();
        // Remove old listeners
        if (unsubscribeLoaded) unsubscribeLoaded();
        if (unsubscribeClosed) unsubscribeClosed();
        if (unsubscribeError) unsubscribeError();
        // Create and load a fresh ad for the next time
        if (isMounted) loadAd();
      });

      unsubscribeError = ad.addAdEventListener(AdEventType.ERROR, (error) => {
        // code 3 = no-fill, code 1 = invalid request, code 2 = network, code 0 = internal
        console.log(`Interstitial failed to load [${error?.code ?? '?'}]:`, error?.message ?? error);
        loadedRef.current = false;
      });

      ad.load();
    };

    loadAd();

    return () => {
      isMounted = false;
      loadedRef.current = false;
      if (unsubscribeLoaded) unsubscribeLoaded();
      if (unsubscribeClosed) unsubscribeClosed();
      if (unsubscribeError) unsubscribeError();
    };
  }, [adUnitId, adAvailable]);

  const showInterstitialAd = useCallback((onDone) => {
    if (!adAvailable || !loadedRef.current || !adRef.current) {
      console.log(adAvailable ? 'Ad not loaded yet' : 'AdMob missing: Skipping interstitial');
      if (onDone) onDone();
      return;
    }

    onDoneRef.current = onDone || null;
    loadedRef.current = false; // დაზღვევა, რომ მეორედ აღარ სცადოს გამოძახება
    try {
      adRef.current.show();
    } catch (error) {
      console.log('Interstitial show error:', error);
      fireOnDone();
    }
  }, [adAvailable]);

  return { showInterstitialAd };
};