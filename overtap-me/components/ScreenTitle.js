import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { COLORS, FONTS } from '../constants/theme';

// 🏷️ ეკრანის სათაური — აქამდე 7 ეკრანში იყო ერთი და იგივე სტილი გადმოკოპირებული
export default function ScreenTitle({ children, color = COLORS.white, size = 36, style }) {
  return (
    <Text
      accessibilityRole="header"
      style={[styles.title, { color, fontSize: size }, style]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: FONTS.title,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 5,
  },
});
