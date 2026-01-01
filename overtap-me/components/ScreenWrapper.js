import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

const ScreenWrapper = ({ children, style }) => {
  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      {/* Gradient: Electric Blue #4FACFE to slightly lighter Blue/White mix */}
      <LinearGradient
        // Defined Primary Gradient + Fade to White for the "Casual" feel
        colors={['#4FACFE', '#00F2FE', '#FFFFFF']} 
        locations={[0, 0.4, 1]}
        style={styles.background}
      />
      <SafeAreaView style={[styles.safeArea, style]}>
        {children}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  safeArea: {
    flex: 1,
  },
});

export default ScreenWrapper;