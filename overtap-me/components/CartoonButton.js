import React, { useRef } from 'react';
import { Text, TouchableWithoutFeedback, StyleSheet, View, Animated, Platform } from 'react-native';
import SoundService from '../services/SoundService';

export default function CartoonButton({ title, subtitle, onPress, variant = 'primary', style, textStyle, disabled }) {
  const pressAnim = useRef(new Animated.Value(0)).current;

  const colors = {
    primary:   { front: '#FFD700',  text: '#FFFFFF', shadow: '#C77D00' }, // Gold
    secondary: { front: '#4FACFE',  text: '#FFFFFF', shadow: '#2E8B57' }, // Blue-ish/Green
    danger:    { front: '#FF6B6B',  text: '#FFFFFF', shadow: '#8B0000' }, // Red
    success:   { front: '#4CD964',  text: '#FFFFFF', shadow: '#2E8B57' }, // Green
    blue:      { front: '#007AFF',  text: '#FFFFFF', shadow: '#004499' }, // 🔵 Deep Blue (New for Online)
    disabled:  { front: '#BDC3C7',  text: '#FFFFFF', shadow: '#7F8C8D' }, // Grey
  };

  const theme = disabled ? colors.disabled : (colors[variant] || colors.primary);

  const handlePressIn = () => {
    if (disabled) return;
    SoundService.play('tap'); 
    SoundService.vibrate('light'); 
    Animated.spring(pressAnim, { toValue: 1, useNativeDriver: false, speed: 30, bounciness: 0 }).start();
  };

  const handlePressOut = () => {
    if (disabled) return;
    Animated.spring(pressAnim, { toValue: 0, useNativeDriver: false, speed: 20, bounciness: 8 }).start();
  };

  const translateY = pressAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 8] });
  const shadowHeight = pressAnim.interpolate({ inputRange: [0, 1], outputRange: [12, 4] });
  const scale = pressAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.98] });

  return (
    <TouchableWithoutFeedback onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut} disabled={disabled}>
      <View style={[styles.container, style, disabled && styles.disabledContainer]}>
        
        {/* SHADOW BASE */}
        <Animated.View style={[styles.shadowLayer, { backgroundColor: theme.shadow, height: shadowHeight, width: '98%', alignSelf: 'center' }]} />
        
        {/* BUTTON FACE */}
        <Animated.View style={[styles.buttonFace, { backgroundColor: theme.front, transform: [{ translateY }, { scale }] }]}>
          <View style={styles.shine} />
          
          {/* TITLE */}
          <Text style={[styles.text, textStyle, { textShadowColor: 'rgba(255, 255, 255, 0.25)' }]}>
            {title}
          </Text>

          {/* SUBTITLE (New) */}
          {subtitle && (
            <Text style={styles.subtitle}>{subtitle}</Text>
          )}

        </Animated.View>
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', height: 85, marginVertical: 6, justifyContent: 'flex-start' }, // Increased height for subtitle
  disabledContainer: { opacity: 0.7 },
  shadowLayer: { position: 'absolute', bottom: 0, borderBottomLeftRadius: 25, borderBottomRightRadius: 25 },
  buttonFace: {
    width: '100%', height: 72, borderRadius: 25, alignItems: 'center', justifyContent: 'center',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 2 }, android: { elevation: 2 } }),
  },
  shine: { position: 'absolute', top: 4, width: '90%', height: 25, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 20 },
  text: { fontSize: 24, fontWeight: '900', color: 'white', letterSpacing: 2, marginTop: 2, textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  
  // New Subtitle Style
  subtitle: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: 'bold',
    marginTop: -2,
    textTransform: 'uppercase',
    letterSpacing: 1
  }
});