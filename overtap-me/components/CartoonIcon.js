import React, { useState } from 'react';
import { View, StyleSheet, TouchableWithoutFeedback, Animated, Platform, Text, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SoundService from '../services/SoundService';

export default function CartoonIcon({ iconName, text, onPress, size = 50, color = '#FFD700', style, isPremium = false, accessibilityLabel }) {
  const [pressAnim] = useState(() => new Animated.Value(0));

  // 💎 Premium Styles
  const borderColor = isPremium ? '#b9f2ff' : 'white';
  const borderWidth = isPremium ? 4 : 3;

  const handlePressIn = () => {
    if (onPress) {
      SoundService.play('tap');
      // 🚀 native driver — ანიმაცია UI thread-ზე (CartoonButton-თან თანმიმდევრულად)
      Animated.spring(pressAnim, { toValue: 1, useNativeDriver: true, speed: 40 }).start();
    }
  };

  const handlePressOut = () => {
    if (onPress) {
      Animated.spring(pressAnim, { toValue: 0, useNativeDriver: true, speed: 40 }).start();
    }
  };

  // Only move the icon down slightly when pressed
  const translateY = pressAnim.interpolate({ inputRange: [0, 1], outputRange: [0, size * 0.08] });

  return (
    <TouchableWithoutFeedback
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
    >
      <View style={[styles.container, style, { width: size, height: size }]}>
        
        {/* Face (The Main Icon Circle) */}
        <Animated.View style={[
          styles.face, 
          { 
            backgroundColor: isPremium ? '#FFD700' : color, 
            width: size, 
            height: size, 
            borderRadius: size / 2,
            borderColor: borderColor,
            borderWidth: borderWidth,
            transform: [{ translateY }] 
          }
        ]}>
          <View style={styles.shine} />
          
          {text ? (
            <Text style={[
              styles.letter, 
              { fontSize: size * 0.5 },
              isPremium && styles.premiumText 
            ]}>
              {text.toUpperCase()}
            </Text>
          ) : (
            <Ionicons name={iconName} size={size * 0.5} color="white" />
          )}

        </Animated.View>

        {/* 👑 IMAGE CROWN for Premium Users */}
        {isPremium && (
          <Image 
             source={require('../assets/images/crown_luxury.png')} 
            style={[styles.crownImage, { width: size * 1, height: size * 1 }]}
            resizeMode="contain"
          />
        )}

      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: 'center', alignItems: 'center' },
  
  face: { 
    justifyContent: 'center', alignItems: 'center',
    // We keep a small subtle shadow on the face itself so it doesn't look totally flat
    ...Platform.select({ 
      ios: { shadowColor: '#000', shadowOffset: {width:0, height:4}, shadowOpacity:0.3 }, 
      android: { elevation: 5 } 
    })
  },
  
  shine: { 
    position: 'absolute', top: '10%', width: '60%', height: '30%', 
    backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 20 
  },
  
  letter: {
    fontFamily: 'TitanOne_400Regular', 
    color: 'white',
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1
  },
  
  premiumText: {
    textShadowColor: '#b9f2ff', 
    textShadowRadius: 4,
    color: '#FFF'
  },
  
  crownImage: {
    position: 'absolute',
    top: -35,
    right: -9, 
    transform: [{rotate: '30deg'}],
    zIndex: 10,
  }
});