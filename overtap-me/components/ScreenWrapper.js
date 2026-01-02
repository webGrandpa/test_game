import React from 'react';
import { View, StyleSheet, SafeAreaView, Platform, StatusBar, ImageBackground } from 'react-native';
import BottomBannerAd from './BottomBannerAd'; 

const BACKGROUNDS = {
  home: require('../assets/images/bg_home.jpeg'),
  duel: require('../assets/images/bg_duel.jpeg'),
  party: require('../assets/images/bg_party.jpeg'),
  bill_split: require('../assets/images/bg_bill.jpeg'),
  results: require('../assets/images/bg_results.jpeg'),
  default: require('../assets/images/bg_home.jpeg'), 
};

export default function ScreenWrapper({ children, style, variant = 'default' }) {
  const bgSource = BACKGROUNDS[variant] || BACKGROUNDS.default;

  return (
    <ImageBackground source={bgSource} style={styles.background} resizeMode="cover">
      <View style={styles.overlay}>
        <SafeAreaView style={styles.safeArea}>
          
          {/* 👇 FIX: Apply 'style' here so your screens can center themselves again */}
          <View style={[{ flex: 1, width: '100%' }, style]}> 
            {children}
          </View>

          {/* 💰 Bottom Banner Ad (Always sits at bottom) */}
          <BottomBannerAd /> 

        </SafeAreaView>
      </View>
      <StatusBar barStyle="light-content" />
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#4FACFE', 
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0, 0.4)', 
  },
  safeArea: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? 35 : 0, 
    alignItems: 'center', 
  },
});