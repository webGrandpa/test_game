import React from 'react';
import { View, StyleSheet } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

// ⚠️ IMPORTANT: We use TestIds.BANNER for testing.
// When you release to the store, change this to your REAL ID: 'ca-app-pub-1432526590927242~6044390864'
const adUnitId = __DEV__ ? TestIds.BANNER : 'ca-app-pub-1432526590927242~6044390864';

export default function BottomBannerAd() {
  return (
    <View style={styles.container}>
      <BannerAd
        unitId={adUnitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{
          requestNonPersonalizedAdsOnly: true,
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
    position: 'absolute',
    bottom: 0,
  },
});