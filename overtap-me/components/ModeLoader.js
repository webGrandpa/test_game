import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, Modal, ActivityIndicator, Dimensions, TouchableOpacity } from 'react-native';

const { width } = Dimensions.get('window');

// 🖼️ IMAGE MAPPING based on your screenshots
// Ensure these filenames match what is in your assets folder!
const LOADER_IMAGES = {
  // Use the "Money/Bill" image for Bill Split
  bill_split:    require('../assets/images/bg_bill.jpeg'),
  
  // Use the "Chaotic/Party" image for Royale & Party (The bottom one in your list)
  party:         require('../assets/images/bg_party.jpeg'), // Or whichever shows the crowd
  online_royale: require('../assets/images/bg_results.jpeg'), 

  // Use the standard "Home/Versus" image for Duels
  duel:          require('../assets/images/private_duel.jpeg'),
  online_duel:   require('../assets/images/bg_duel.jpeg'), 

  // Default fallback
  default:       require('../assets/images/bg_home.jpeg')
};

export default function ModeLoader({ visible, mode, message = "LOADING", onCancel }) {
  const [dots, setDots] = useState('');

  // 🔄 Dynamic Dots Animation
  useEffect(() => {
    if (!visible) return;
    const interval = setInterval(() => {
      setDots(prev => prev.length < 3 ? prev + '.' : '');
    }, 500); 
    return () => clearInterval(interval);
  }, [visible]);

  if (!visible) return null;

  const imageSource = LOADER_IMAGES[mode] || LOADER_IMAGES.default;

  return (
    <Modal transparent={true} animationType="fade" visible={visible}>
      <View style={styles.overlay}>
        
        {/* 🖼️ The Big Art Card */}
        <View style={styles.card}>
          <Image 
            source={imageSource} 
            style={styles.image} 
            resizeMode="cover" 
          />
          
          {/* Dark Gradient Overlay on text area so text is readable */}
          <View style={styles.textOverlay}>
            <Text style={styles.loadingText}>
              {message}{dots}
            </Text>
            <ActivityIndicator size="large" color="#FFD700" style={{marginTop: 15}} />
            
            {/* ❌ CANCEL BUTTON */}
            {onCancel && (
              <TouchableOpacity onPress={onCancel} style={styles.cancelButton}>
                <Text style={styles.cancelText}>CANCEL</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)', // Darker background
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: width * 0.85,  // 85% of screen width
    height: width * 1.1,  // Taller than wide (Portrait aspect)
    backgroundColor: '#fff',
    borderRadius: 30,
    overflow: 'hidden', // Clips the image to the rounded corners
    borderWidth: 5,
    borderColor: '#FFD700', // Gold border frame
    shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.5, shadowRadius: 20, elevation: 15,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  textOverlay: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    height: '35%', // Increased height for better readability
    backgroundColor: 'rgba(0,0,0,0.85)', // Darker overlay
    justifyContent: 'center',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
    paddingBottom: 20
  },
  loadingText: {
    fontFamily: 'TitanOne_400Regular',
    fontSize: 32, // Larger text
    color: 'white',
    letterSpacing: 2,
    textAlign: 'center',
    textShadowColor: 'black', textShadowOffset: {width: 2, height: 2}, textShadowRadius: 0
  },
  cancelButton: {
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)'
  },
  cancelText: {
    color: '#FF6B6B',
    fontWeight: 'bold',
    fontSize: 14,
    letterSpacing: 1
  }
});