import React from 'react';
import { View, StyleSheet } from 'react-native';
// 👇 Real Ads Imported
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

export default function BottomBannerAd() {
  // Use TestIds in development, Real ID in production
  const adUnitId = __DEV__ ? TestIds.BANNER : 'ca-app-pub-1432526590927242/2303939486';

  return (
    <View style={styles.bannerContainer}>
      <BannerAd
        unitId={adUnitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bannerContainer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});