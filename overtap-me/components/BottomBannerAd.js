import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import PremiumService from '../services/PremiumService'; 

// 🛑 COMMENT OUT REAL ADS FOR TESTING IN EXPO GO
// import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

export default function BottomBannerAd() {
  // Mock logic: If you want to test hiding ads when premium, we can keep that check
  // But for now, let's just render a placeholder or null
  
  return (
    <View style={styles.bannerContainer}>
       {/* Placeholder so you can see where the ad will be */}
       <Text style={styles.text}>[BANNER AD HERE]</Text>
    </View>
  );

  /* // 👇 REAL CODE (Uncomment this before running 'eas build')
  const adUnitId = __DEV__ ? TestIds.BANNER : 'ca-app-pub-xxxxxxxx/xxxxxxx';
  return (
    <View style={styles.bannerContainer}>
      <BannerAd
        unitId={adUnitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
      />
    </View>
  );
  */
}

const styles = StyleSheet.create({
  bannerContainer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    height: 50, // Standard ad height
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000', // Black background to simulate ad
  },
  text: {
    color: '#555',
    fontSize: 10,
    fontWeight: 'bold'
  }
});