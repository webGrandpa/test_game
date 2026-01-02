import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

// 🛑 ADS DISABLED FOR EXPO GO TESTING
export default function BottomBannerAd() {
  return (
    <View style={styles.container}>
      <Text style={{fontSize: 10, color: '#ccc'}}>Ad Space (Hidden in Dev)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f0f0',
  },
});