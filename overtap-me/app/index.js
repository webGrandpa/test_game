import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';
import SoundService from '../services/SoundService';

// 💰 1. Import Ad Components
import BottomBannerAd from '../components/BottomBannerAd';
import { useInterstitialAd } from '../hooks/useInterstitialAd';

export default function Home() {
  const router = useRouter();
  const floatAnim = useRef(new Animated.Value(0)).current;

  // 💰 2. Initialize the hook so it starts "Pre-loading" the ad in the background
  // We won't show it here, but it will be ready for the game screen!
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
      
      {/* 👑 TITLE */}
      <Animated.View style={[styles.header, { transform: [{ translateY: floatAnim }, { rotate: '-5deg' }] }]}>
        <Text style={styles.titleTop}>OVERTAP</Text>
        <Text style={styles.titleBottom}>ME</Text>
      </Animated.View>

      <View style={styles.menuContainer}>
        <View style={styles.menuContent}>
          <CartoonButton 
            title="CREATE ROOM" 
            onPress={() => router.push('/create')}
            style={styles.btnSpacing}
          />
          <CartoonButton 
            title="JOIN ROOM" 
            onPress={() => router.push('/join')} 
            style={styles.btnSpacing}
          />
          <View style={styles.row}>
            <View style={{flex: 1, marginRight: 8}}>
              <CartoonButton 
                title="PROFILE" 
                variant="secondary"
                onPress={() => router.push('/profile')} 
                textStyle={{fontSize: 18}}
              />
            </View>
            <View style={{flex: 1, marginLeft: 8}}>
              <CartoonButton 
                title="SETTINGS" 
                variant="danger" 
                onPress={() => router.push('/settings')} 
                textStyle={{fontSize: 18}}
              />
            </View>
          </View>
        </View>
      </View>

      <Text style={styles.footer}>v1.0.0</Text>

      {/* 💰 3. Add the Banner Ad at the bottom of the Menu */}
      <BottomBannerAd />

    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  
  header: { 
    marginBottom: 50, 
    alignItems: 'center',
  },
  
  titleTop: { 
    fontFamily: 'TitanOne_400Regular', 
    fontSize: 55, 
    color: '#FFFFFF', 
    textShadowColor: '#000', 
    textShadowOffset: { width: 2, height: 2 }, 
    textShadowRadius: 0, 
    marginBottom: -15, 
    zIndex: 2,
    letterSpacing: 2,
  },
  
  titleBottom: { 
    fontFamily: 'TitanOne_400Regular',
    fontSize: 80, 
    color: '#FFD700', // Gold
    textShadowColor: '#C77D00', 
    textShadowOffset: { width: 0, height: 4 }, 
    textShadowRadius: 0,
    zIndex: 1,
    letterSpacing: 2,
  },

  menuContainer: { width: '100%', maxWidth: 340 },
  menuContent: { gap: 15 },
  row: { flexDirection: 'row' },
  btnSpacing: { marginBottom: 5 },
  
  // Adjusted footer to sit above the ad
  footer: { 
    position: 'absolute', 
    bottom: 60, // Moved up to make room for Banner
    color: 'rgba(255,255,255,0.7)', 
    fontSize: 12, 
    fontWeight: 'bold' 
  },
});