import React, { useState } from 'react';
import { View, Platform, StyleSheet } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

// 🚨 REPLACE WITH YOUR REAL IDS FROM ADMOB DASHBOARD
// (These are currently set to placeholders or your specific IDs if you added them before)
const productionID = Platform.select({
  ios: 'ca-app-pub-1432526590927242~2105145854', 
  android: 'ca-app-pub-1432526590927242~6044390864',
});

// Auto-switch to TestID in development
const adUnitId = __DEV__ ? TestIds.BANNER : productionID;

export default function BottomBannerAd() {
  const [adFailed, setAdFailed] = useState(false);

  // If ad fails to load, don't show an empty white box
  if (adFailed) return null; 

  return (
    <View style={styles.container}>
      <BannerAd
        unitId={adUnitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{
          requestNonPersonalizedAdsOnly: true,
        }}
        onAdFailedToLoad={(error) => {
          console.error('Banner Ad failed to load: ', error);
          setAdFailed(true);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute', // Keeps it pinned to the bottom
    bottom: 0,
    backgroundColor: 'transparent', // Looks better over game backgrounds
  },
});