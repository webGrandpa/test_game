import React, { useRef } from 'react';
import { View, StyleSheet, TouchableWithoutFeedback, Animated, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SoundService from '../services/SoundService';

export default function CartoonIcon({ iconName, onPress, size = 50, color = '#FFD700' }) {
  const pressAnim = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    SoundService.play('tap');
    Animated.spring(pressAnim, { toValue: 1, useNativeDriver: false, speed: 40 }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressAnim, { toValue: 0, useNativeDriver: false, speed: 40 }).start();
  };

  const translateY = pressAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 4] });
  const shadowHeight = pressAnim.interpolate({ inputRange: [0, 1], outputRange: [6, 2] });

  return (
    <TouchableWithoutFeedback onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
      <View style={[styles.container, { width: size, height: size }]}>
        
        {/* Shadow */}
        <Animated.View style={[
          styles.shadow, 
          { 
            backgroundColor: '#C77D00', // Darker Gold
            height: shadowHeight, 
            width: size, 
            borderRadius: size / 2 
          }
        ]} />

        {/* Face */}
        <Animated.View style={[
          styles.face, 
          { 
            backgroundColor: color, 
            width: size, 
            height: size, 
            borderRadius: size / 2,
            transform: [{ translateY }] 
          }
        ]}>
          <View style={styles.shine} />
          <Ionicons name={iconName} size={size * 0.5} color="white" />
        </Animated.View>

      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: 'flex-start', alignItems: 'center' },
  shadow: { position: 'absolute', bottom: 0 },
  face: { 
    justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: 'white',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: {width:0, height:2}, shadowOpacity:0.2 }, android: { elevation: 3 } })
  },
  shine: { 
    position: 'absolute', top: 5, width: '60%', height: '30%', 
    backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 20 
  }
});