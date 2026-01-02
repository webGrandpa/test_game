import React, { useRef } from 'react';
import { Text, TouchableWithoutFeedback, StyleSheet, View, Animated, Platform } from 'react-native';
import SoundService from '../services/SoundService';

export default function CartoonButton({ title, onPress, variant = 'primary', style, textStyle, disabled }) {
  const pressAnim = useRef(new Animated.Value(0)).current;

  const colors = {
    primary:   { front: '#FFD700',  text: '#FFFFFF' }, // Gold
    secondary: { front: '#4FACFE',  text: '#FFFFFF' }, // Blue
    danger:    { front: '#FF6B6B',  text: '#FFFFFF' }, // Red
    success:   { front: '#4CD964',  text: '#FFFFFF' }, // Green
    disabled:  { front: '#BDC3C7',  text: '#FFFFFF' }, // Grey
  };

  const theme = disabled ? colors.disabled : (colors[variant] || colors.primary);

  const handlePressIn = () => {
    if (disabled) return;
    SoundService.play('tap'); 
    SoundService.vibrate('light'); 
    Animated.spring(pressAnim, {
      toValue: 1,
      useNativeDriver: false,
      speed: 30,
      bounciness: 0,
    }).start();
  };

  const handlePressOut = () => {
    if (disabled) return;
    Animated.spring(pressAnim, {
      toValue: 0,
      useNativeDriver: false,
      speed: 20,
      bounciness: 8,
    }).start();
  };

  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 8]
  });

  const shadowHeight = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 4]
  });

  const scale = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.98] 
  });

  return (
    <TouchableWithoutFeedback
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
    >
      <View style={[styles.container, style, disabled && styles.disabledContainer]}>
        
        {/* SHADOW BASE */}
        <Animated.View style={[
          styles.shadowLayer, 
          { 
            backgroundColor: theme.shadow,
            height: shadowHeight, 
            width: '98%',
            alignSelf: 'center'
          }
        ]} />
        
        {/* BUTTON FACE */}
        <Animated.View style={[
            styles.buttonFace,
            { 
              backgroundColor: theme.front,
              transform: [{ translateY }, { scale }]
            }
        ]}>
          
          {/* SHINE highlight */}
          <View style={styles.shine} />

          {/* TEXT with White Glow */}
          <Text style={[
            styles.text, 
            textStyle, 
            { textShadowColor: 'rgba(255, 255, 255, 0.25)' } // 👈 Small white shadow, low opacity
          ]}>
            {title}
          </Text>

        </Animated.View>
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 80,
    marginVertical: 6,
    justifyContent: 'flex-start',
  },
  disabledContainer: {
    opacity: 0.7,
  },
  shadowLayer: {
    position: 'absolute',
    bottom: 0,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  buttonFace: {
    width: '100%',
    height: 68,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0, // 👈 Deleted Underline (Border)
    
    // Slight elevation for depth
    ...Platform.select({
        ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 2 },
        android: { elevation: 2 }
    }),
  },
  shine: {
    position: 'absolute',
    top: 4,
    width: '90%',
    height: 25,
    backgroundColor: 'rgba(255,255,255,0.25)', 
    borderRadius: 20,
  },
  text: {
    fontSize: 24,
    fontWeight: '900',
    color: 'white',
    letterSpacing: 2,
    marginTop: 2,
    // 👈 White Shadow Settings
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});