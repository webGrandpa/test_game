// ----------------------------------------------------------------------
// 🚨 AD CONFIGURATION
// ----------------------------------------------------------------------

// Set this to TRUE to force Test Ads even in production builds (e.g. for internal testing)
// Set this to FALSE to use Real Ads in production builds
const FORCE_TEST_MODE = false;

const REAL_AD_IDS = {
  BANNER: 'ca-app-pub-1432526590927242/2303939486',
  INTERSTITIAL: 'ca-app-pub-1432526590927242/4195605659',
};

// Default Google Test IDs (Safe fallback if module is missing)
const DEFAULT_TEST_IDS = {
  BANNER: 'ca-app-pub-3940256099942544/6300978111',
  INTERSTITIAL: 'ca-app-pub-3940256099942544/1033173712',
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
