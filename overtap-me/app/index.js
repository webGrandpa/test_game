import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons'; // Ensure you have this: npx expo install @expo/vector-icons
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenWrapper from '../../components/ScreenWrapper';
import CartoonButton from '../../components/CartoonButton';
import SoundService from '../../services/SoundService';
import BottomBannerAd from '../../components/BottomBannerAd';
import { useInterstitialAd } from '../../hooks/useInterstitialAd';

export default function Home() {
  const router = useRouter();
  const floatAnim = useRef(new Animated.Value(0)).current;

  // Pre-load ad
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
      
      {/* 👤 TOP RIGHT PROFILE ICON */}
      <TouchableOpacity 
        style={styles.profileIcon} 
        onPress={() => router.push('/profile')}
        activeOpacity={0.7}
      >
        <Ionicons name="person" size={24} color="#FFF" />
      </TouchableOpacity>

      {/* 👑 TITLE */}
      <Animated.View style={[styles.header, { transform: [{ translateY: floatAnim }, { rotate: '-5deg' }] }]}>
        <Text style={styles.titleTop}>OVERTAP</Text>
        <Text style={styles.titleBottom}>ME</Text>
      </Animated.View>

      <View style={styles.menuContainer}>
        <View style={styles.menuContent}>
          
          {/* 1. ONLINE MATCHMAKING (Blue) */}
          <CartoonButton 
            title="ONLINE MATCH" 
            subtitle="Find an Opponent"
            variant="blue" 
            onPress={() => router.push('/lobby/online')} // Make sure this route exists or points to join for now
            style={styles.btnSpacing}
          />

          {/* 2. JOIN ROOM (Secondary) */}
          <CartoonButton 
            title="JOIN ROOM" 
            subtitle="Enter Room Code"
            variant="secondary"
            onPress={() => router.push('/join')} 
            style={styles.btnSpacing}
          />

          {/* 3. CREATE ROOM (Primary) */}
          <CartoonButton 
            title="CREATE ROOM"
            subtitle="Private Party"
            variant="primary" 
            onPress={() => router.push('/create')}
            style={styles.btnSpacing}
          />

          {/* 4. SETTINGS (Small Button) */}
           <CartoonButton 
            title="SETTINGS" 
            variant="danger" 
            onPress={() => router.push('/settings')} 
            style={{marginTop: 10, height: 60}} // Smaller
            textStyle={{fontSize: 20}}
          />

        </View>
      </View>

      <Text style={styles.footer}>v1.1</Text>

      {/* 💰 Banner Ad */}
      <BottomBannerAd />

    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  
  // Profile Icon Style
  profileIcon: {
    position: 'absolute', top: 60, right: 25, width: 50, height: 50, borderRadius: 25,
    backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)', zIndex: 10,
    shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.3, elevation: 5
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