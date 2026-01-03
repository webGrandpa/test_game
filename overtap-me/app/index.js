import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';
import CartoonIcon from '../components/CartoonIcon'; // 👈 Import new icon
import SoundService from '../services/SoundService';
import BottomBannerAd from '../components/BottomBannerAd';
import { useInterstitialAd } from '../hooks/useInterstitialAd';

export default function Home() {
  const router = useRouter();
  const floatAnim = useRef(new Animated.Value(0)).current;

  useInterstitialAd();

  useEffect(() => {
    SoundService.init(); 
    const checkUser = async () => {
      const storedName = await AsyncStorage.getItem('userName');
      if (!storedName) {
        const randomName = `Player${Math.floor(Math.random() * 1000)}`;
        await AsyncStorage.setItem('userName', randomName);
      }
    };
    checkUser();

    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -15, duration: 2000, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 1500, useNativeDriver: true })
      ])
    ).start();
  }, []);

  return (
    <ScreenWrapper variant="home" style={styles.container}>
      
      {/* 👤 PROFILE ICON (LEFT SIDE) */}
      <View style={styles.profileContainer}>
        <CartoonIcon 
          iconName="person" 
          size={60} 
          onPress={() => router.push('/profile')} 
        />
      </View>

      {/* 👑 TITLE */}
      <Animated.View style={[styles.header, { transform: [{ translateY: floatAnim }, { rotate: '-5deg' }] }]}>
        <Text style={styles.titleTop}>OVERTAP</Text>
        <Text style={styles.titleBottom}>ME</Text>
      </Animated.View>

      <View style={styles.menuContainer}>
        <View style={styles.menuContent}>
          
          {/* 1. CREATE ROOM (Private) - Now links to Mode Selection */}
          <CartoonButton 
            title="CREATE ROOM"
            subtitle="Private Party • Duel • Bill Split"
            variant="primary" 
            onPress={() => router.push('/modes/private')} 
            style={styles.btnSpacing}
          />

          {/* 2. ONLINE MATCH (Online) - Now links to Mode Selection */}
          <CartoonButton 
            title="ONLINE MATCH" 
            subtitle="Ranked 1v1 • Battle Royale"
            variant="blue" 
            onPress={() => router.push('/modes/online')} 
            style={styles.btnSpacing}
          />

          {/* 3. JOIN ROOM */}
          <CartoonButton 
            title="JOIN ROOM" 
            subtitle="Enter Room Code"
            variant="secondary"
            onPress={() => router.push('/join')} 
            style={styles.btnSpacing}
          />

          {/* 4. SETTINGS */}
           <CartoonButton 
            title="SETTINGS" 
            variant="danger" 
            onPress={() => router.push('/settings')} 
            style={{marginTop: 10, height: 65}} 
            textStyle={{fontSize: 22}}
          />

        </View>
      </View>

      <Text style={styles.footer}>v1.0</Text>
      <BottomBannerAd />

    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  
  profileContainer: {
    position: 'absolute',
    top: 60,
    left: 25, // 👈 Left side
    zIndex: 10
  },

  header: { marginBottom: 30, alignItems: 'center' },
  titleTop: { 
    fontFamily: 'TitanOne_400Regular', fontSize: 55, color: '#FFFFFF', 
    textShadowColor: '#000', textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 0, 
    marginBottom: -15, zIndex: 2, letterSpacing: 2 
  },
  titleBottom: { 
    fontFamily: 'TitanOne_400Regular', fontSize: 80, color: '#FFD700', 
    textShadowColor: '#C77D00', textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 0, 
    zIndex: 1, letterSpacing: 2 
  },

  menuContainer: { width: '100%', maxWidth: 340 },
  menuContent: { gap: 5 }, 
  btnSpacing: { marginBottom: 5 },
  
  footer: { position: 'absolute', bottom: 60, color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: 'bold' },
});