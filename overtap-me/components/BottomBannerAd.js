import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

// Use TestIds.BANNER for development. Replace with your actual Ad Unit ID in production.
const adUnitId = __DEV__ ? TestIds.BANNER : 'YOUR-IOS-OR-ANDROID-BANNER-ID';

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
    backgroundColor: '#FFFFFF', // Pure White background to match theme
    borderTopWidth: 3,
    borderTopColor: '#f0f0f0', // Subtle separator
    paddingVertical: 10,
    // Ensure it sits at the bottom safely
    paddingBottom: Platform.OS === 'ios' ? 20 : 10, 
  },
});