<<<<<<< HEAD
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

// ⚠️ IMPORTANT: We use TestIds.BANNER for testing.
// When you release to the store, change this to your REAL ID: 'ca-app-pub-1432526590927242~6044390864'
const adUnitId = __DEV__ ? TestIds.BANNER : 'ca-app-pub-1432526590927242~6044390864';
=======
import React, { useState } from 'react';
import { View, Platform, StyleSheet } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

// 🚨 REPLACE WITH YOUR REAL IDS FROM ADMOB DASHBOARD
const productionID = Platform.select({
  ios: 'ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx', 
  android: 'ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx',
});

// Auto-switch to TestID in development
const adUnitId = __DEV__ ? TestIds.BANNER : productionID;
>>>>>>> v1.0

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
<<<<<<< HEAD
=======
        onAdFailedToLoad={(error) => {
            console.error('Ad failed to load: ', error);
            setAdFailed(true);
        }}
>>>>>>> v1.0
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
<<<<<<< HEAD
    position: 'absolute',
    bottom: 0,
=======
    // iOS usually needs a little padding at the bottom for the home bar
    paddingBottom: Platform.OS === 'ios' ? 0 : 0, 
    backgroundColor: 'transparent'
>>>>>>> v1.0
  },
});