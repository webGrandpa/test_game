import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
// [PURCHASES DISABLED]
// import PremiumService from '../services/PremiumService';
import { AdConfig } from '../services/AdConfig';

let BannerAd = null;
let BannerAdSize = null;

try {
  const mobileAds = require('react-native-google-mobile-ads');
  BannerAd = mobileAds.BannerAd;
  BannerAdSize = mobileAds.BannerAdSize;
} catch (error) {
  console.log('AdMob not available (Expo Go detected)');
}

export default function BottomBannerAd() {
  if (!BannerAd) {
    return null; 
  }

  // 👇 REAL CODE
  const adUnitId = AdConfig.BANNER_ID;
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
    height: 50, // Standard ad height
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent', 
  },
  text: {
    color: '#555',
    fontSize: 10,
    fontWeight: 'bold'
  }
});