import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';

const CartoonButton = ({ title, onPress, variant = 'primary', style }) => {
  
  // Color configuration based on the Style Guide
  const backgroundColor = variant === 'danger' ? '#FF6B6B' : '#4FACFE';
  const textColor = '#FFFFFF';

  return (
    <TouchableOpacity 
      onPress={onPress} 
      activeOpacity={0.8} 
      style={[styles.buttonContainer, style]}
    >
      <View style={[styles.buttonFace, { backgroundColor }]}>
        <Text style={[styles.text, { color: textColor }]}>
          {title.toUpperCase()}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  buttonContainer: {
    marginVertical: 10,
    width: '100%',
    // Shadow logic for "Clickable" feel
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 0, // Hard shadow for cartoon look
    elevation: 6,
  },
  buttonFace: {
    borderRadius: 25, // Pill shape
    borderWidth: 3,
    borderColor: '#FFFFFF', // Thick white border
    paddingVertical: 15,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 18,
    fontWeight: '800', // "Chunky" text
    letterSpacing: 1.5,
  },
});

export default CartoonButton;