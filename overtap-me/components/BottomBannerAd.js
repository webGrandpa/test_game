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
            console.error('Ad failed to load: ', error);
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
    // iOS usually needs a little padding at the bottom for the home bar
    paddingBottom: Platform.OS === 'ios' ? 0 : 0, 
    backgroundColor: 'transparent'
  },
});