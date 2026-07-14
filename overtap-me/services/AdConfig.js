// ----------------------------------------------------------------------
// 🚨 AD CONFIGURATION
// ----------------------------------------------------------------------

import { Platform } from 'react-native';

// Set this to TRUE to force Test Ads even in production builds (e.g. for internal testing)
// Set this to FALSE to use Real Ads in production builds
// 🚨🚨🚨 ახლა TRUE-ზეა დიაგნოსტიკური ექსპერიმენტისთვის: ააწყვე release APK (eas build --profile preview)
// და თუ სატესტო რეკლამები გამოჩნდა → კოდი მუშაობს და პრობლემა AdMob ანგარიშშია.
// ⚠️ PLAY STORE-ზე ატვირთვამდე აუცილებლად დააბრუნე FALSE-ზე!
const FORCE_TEST_MODE = true;

const REAL_AD_IDS = {
  BANNER: Platform.OS === 'android' 
    ? 'ca-app-pub-1432526590927242/2303939486' 
    : 'YOUR_IOS_BANNER_AD_UNIT_ID', // ⚠️ TODO (Apple Store): როცა აიოსზე ატვირთავთ, აქ ჩასვით iOS-ის ბანერის ID
  INTERSTITIAL: Platform.OS === 'android' 
    ? 'ca-app-pub-1432526590927242/4195605659' 
    : 'YOUR_IOS_INTERSTITIAL_AD_UNIT_ID', // ⚠️ TODO (Apple Store): როცა აიოსზე ატვირთავთ, აქ ჩასვით iOS-ის Interstitial-ის ID
};

// Default Google Test IDs (Safe fallback if module is missing)
const DEFAULT_TEST_IDS = {
  BANNER: Platform.OS === 'android' ? 'ca-app-pub-3940256099942544/6300978111' : 'ca-app-pub-3940256099942544/2934735716',
  INTERSTITIAL: Platform.OS === 'android' ? 'ca-app-pub-3940256099942544/1033173712' : 'ca-app-pub-3940256099942544/4411468910',
};

let TestIds = DEFAULT_TEST_IDS;

try {
  const mobileAds = require('react-native-google-mobile-ads');
  if (mobileAds.TestIds) {
    TestIds = mobileAds.TestIds;
  }
} catch (error) {
  console.log('AdMob TestIds not available (Expo Go detected)');
}

// ----------------------------------------------------------------------

const shouldUseTestAds = __DEV__ || FORCE_TEST_MODE;

export const AdConfig = {
  BANNER_ID: shouldUseTestAds ? TestIds.BANNER : REAL_AD_IDS.BANNER,
  INTERSTITIAL_ID: shouldUseTestAds ? TestIds.INTERSTITIAL : REAL_AD_IDS.INTERSTITIAL,
};

// iOS-ის ID-ები ჯერ placeholder-ებია ('YOUR_IOS_...') — ვალიდური unit ID ყოველთვის 'ca-app-pub-'-ით იწყება.
// ეს guard იცავს iOS release-ს გარანტირებულად ჩავარდნილი მოთხოვნებისგან.
export const isAdUnitConfigured = (adUnitId) =>
  typeof adUnitId === 'string' && adUnitId.startsWith('ca-app-pub-');
