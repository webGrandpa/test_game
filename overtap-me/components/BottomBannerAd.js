import React, { useState, useEffect } from 'react'; // Add useEffect
import { View, Platform, StyleSheet } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import PremiumService from '../services/PremiumService'; // Import the service

// ... keep your ID constants here ...
const adUnitId = TestIds.BANNER;

export default function BottomBannerAd() {
  const [adFailed, setAdFailed] = useState(false);
  const [isPremium, setIsPremium] = useState(false); // 1. New State

  // 2. Check Premium Status on mount
  useEffect(() => {
    const checkPremium = async () => {
      const status = await PremiumService.isPremium();
      setIsPremium(status);
    };
    checkPremium();
  }, []);

  // 3. IF PREMIUM, RETURN NOTHING (No Ad!)
  if (isPremium || adFailed) return null; 

  return (
    <View style={styles.container}>
      <BannerAd
        unitId={adUnitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
        onAdFailedToLoad={(error) => {
            console.error('Banner failed', error);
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