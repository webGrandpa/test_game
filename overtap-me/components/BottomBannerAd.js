import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

// 🛡️ SAFE MODE: Real Ads are disabled to prevent Expo Go crashes.
// When you are ready to build the real app (APK/IPA), we will uncomment the real code.
export default function BottomBannerAd() {
  return (
    <View style={styles.placeholderContainer}>
      <Text style={styles.placeholderText}>Ads (Visible in Real Build)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholderContainer: {
    width: '100%',
    height: 50,
    backgroundColor: 'rgba(0,0,0,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
  },
  placeholderText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 10,
    fontWeight: 'bold',
  },
});