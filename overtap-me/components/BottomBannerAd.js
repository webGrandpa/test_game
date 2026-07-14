import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AdConfig, isAdUnitConfigured } from '../services/AdConfig';

let BannerAd = null;
let BannerAdSize = null;

try {
  const mobileAds = require('react-native-google-mobile-ads');
  BannerAd = mobileAds.BannerAd;
  BannerAdSize = mobileAds.BannerAdSize;
} catch (error) {
  console.log('AdMob not available (Expo Go detected)');
}

// ერთი no-fill სამუდამოდ არ უნდა მალავდეს ბანერს — 30 წამში ერთხელ ხელახლა ვცდით
const RETRY_DELAY_MS = 30000;

export default function BottomBannerAd() {
  const [adFailed, setAdFailed] = useState(false);
  const [lastError, setLastError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);
  const retryTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  const adUnitId = AdConfig.BANNER_ID;

  // AdMob native მოდული არ არის (Expo Go) ან ID ჯერ placeholder-ია (iOS TODO)
  if (!BannerAd || !isAdUnitConfigured(adUnitId)) {
    return null;
  }

  if (adFailed) {
    // Dev რეჟიმში ერორი ეკრანზეც ჩანდეს, რომ "ჩუმად გაქრობა" აღარ მოხდეს
    if (__DEV__ && lastError) {
      return (
        <View style={styles.bannerContainer}>
          <Text style={styles.debugText}>Banner error: {lastError}</Text>
        </View>
      );
    }
    return null;
  }

  return (
    <View style={styles.bannerContainer}>
      <BannerAd
        key={retryKey}
        unitId={adUnitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        // 🚨 ამოვიღეთ requestOptions, რომ ძვირადღირებული რეკლამებიც წამოვიდეს
        onAdFailedToLoad={(error) => {
          // code 3 = no-fill (AdMob-ს არაფერი აქვს საჩვენებელი — ხშირად ახალი ანგარიშის/დაუმტკიცებელი აპის ნიშანი)
          // code 1 = invalid request (არასწორი unit ID), code 0 = internal error, code 2 = network error
          console.error(`Banner Ad failed to load [${error?.code ?? '?'}]: ${error?.message ?? error}`);
          if (__DEV__) {
            setLastError(`${error?.code ?? '?'} ${error?.message ?? ''}`.trim());
          }
          setAdFailed(true);
          if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
          retryTimerRef.current = setTimeout(() => {
            setAdFailed(false);
            setRetryKey((k) => k + 1);
          }, RETRY_DELAY_MS);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bannerContainer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    // 🚨 height: 50 ამოვიღეთ! მივცეთ უფლება ბანერს, თვითონ აირჩიოს თავისი სიმაღლე.
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  debugText: {
    fontSize: 10,
    color: '#FF6B6B',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  }
});