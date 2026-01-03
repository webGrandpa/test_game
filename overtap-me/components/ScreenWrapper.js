import React from 'react';
import { View, StyleSheet, SafeAreaView, Platform, StatusBar, ImageBackground } from 'react-native';
import BottomBannerAd from './BottomBannerAd'; 

export default function ScreenWrapper({ children, style }) {
  // ☁️ Use your NEW "Clean" background here (bg_universal.png)
  // If you haven't generated it yet, use a solid color temporarily.
  const bgSource = require('../assets/images/bg_universal.jpeg'); 

  return (
    <ImageBackground source={bgSource} style={styles.background} resizeMode="cover">
      {/* Light overlay to ensure text contrast */}
      <View style={styles.overlay}>
        <SafeAreaView style={styles.safeArea}>
          
          {/* Main Content */}
          <View style={[{ flex: 1, width: '100%' }, style]}> 
            {children}
          </View>

          {/* Ad Banner */}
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
    backgroundColor: 'rgba(255,255,255, 0.05)',
  },
  safeArea: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? 35 : 0, 
    alignItems: 'center', 
  },
});