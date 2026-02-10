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

/*
  🎨 ASSET GUIDANCE:
  - Backgrounds: assets/images/ (bg_home.jpeg, bg_universal.jpeg, etc.)
  - Icons: assets/images/ (icon.png, badge_vip.png)
  - To change seasons: Overwrite these files with new themed images!
*/

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#1E90FF', // changed to a darker blue for fallback
  },
  overlay: {
    flex: 1,
    // 👇 Darker overlay for better white text contrast
    backgroundColor: 'rgba(0,0,0, 0.2)', 
  },
  safeArea: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? 35 : 0, 
    alignItems: 'center', 
  },
});