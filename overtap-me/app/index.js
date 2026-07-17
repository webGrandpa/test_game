import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity, Image, Platform } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';
import CartoonIcon from '../components/CartoonIcon'; 
import SoundService from '../services/SoundService';
// [PURCHASES DISABLED - Not available in Georgia]
// import PremiumService from '../services/PremiumService';
// import PremiumModal from '../components/PremiumModal';
import { useAlert } from '../context/AlertContext';

export default function Home() {
  const router = useRouter();
  const { showAlert } = useAlert();
  const floatAnim = useRef(new Animated.Value(0)).current;
  // [PURCHASES DISABLED]
  // const [isPremium, setIsPremium] = useState(false);
  // const [modalVisible, setModalVisible] = useState(false);
  const isPremium = false;
  const [userName, setUserName] = useState('');


  // 🔄 RELOAD DATA WHENEVER SCREEN IS FOCUSED
  useFocusEffect(
    useCallback(() => {
      const fetchData = async () => {
        // [PURCHASES DISABLED]
        // const status = await PremiumService.isPremium();
        // setIsPremium(status);

        // 2. Check User Name
        let storedName = await AsyncStorage.getItem('userName');
        if (!storedName) {
            storedName = `Player${Math.floor(Math.random() * 1000)}`;
            await AsyncStorage.setItem('userName', storedName);
        }
        setUserName(storedName);
      };

      fetchData();
      SoundService.init(); 
    }, [])
  );

  useEffect(() => {
    // [PURCHASES DISABLED]
    // PremiumService.initIAP();
    // PremiumService.addListener(setIsPremium);

    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -15, duration: 2000, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 1500, useNativeDriver: true })
      ])
    ).start();

    // return () => {
    //   PremiumService.removeListener(setIsPremium);
    //   PremiumService.endIAP();
    // };
  }, []);

  // [PURCHASES DISABLED]
  // const handleNoAdsPress = () => {
  //   if (isPremium) return;
  //   setModalVisible(true);
  // };
  //
  // const handleBuyReal = async () => {
  //   setModalVisible(false);
  //   const success = await PremiumService.buyPremium();
  //   if (success) {
  //     SoundService.play('win');
  //   } else {
  //     showAlert("Error", "Could not start purchase. Please try again.");
  //   }
  // };

  return (
    <ScreenWrapper variant="home" style={styles.container}>
      
      {/* 2. PROFILE SECTION (Top Left) */}
      <View style={styles.leftContainer}>
        <CartoonIcon 
          text={userName ? userName.charAt(0) : '?'} 
          size={60} 
          isPremium={isPremium} 
          onPress={() => router.push('/profile')} 
        />
        
        {/* [PURCHASES DISABLED - VIP badge hidden]
        {!isPremium && (
          <TouchableOpacity 
            style={styles.vipBadgeContainer} 
            activeOpacity={0.8}
            onPress={handleNoAdsPress}
          >
            <Image 
              source={require('../assets/images/badge_vip.png')} 
              style={{ width: 55, height: 55 }} 
              resizeMode="contain"
            />
          </TouchableOpacity>
        )}
        */}

        {/* 🏆 LEADERBOARD ICON */}
        <TouchableOpacity 
          style={styles.vipBadgeContainer} 
          activeOpacity={0.8}
          onPress={() => router.push('/leaderboard')}
        >
          <Image 
            source={require('../assets/images/leaderboard.png')} 
            style={{ width: 55, height: 55 }} 
            resizeMode="contain"
          />
        </TouchableOpacity>
      </View>

      {/* 👑 TITLE */}
      <Animated.View style={[styles.header, { transform: [{ translateY: floatAnim }, { rotate: '-5deg' }] }]}>
        <Text style={[styles.titleTop, isPremium && styles.premiumText]}>OVERTAP</Text>
        <Text style={[styles.titleBottom, isPremium && styles.premiumTextGold]}>ME</Text>
      </Animated.View>

      <View style={styles.menuContainer}>
        <View style={styles.menuContent}>
          <CartoonButton title="CREATE ROOM" subtitle="Private Party • Duel • Bill Split" variant="primary" onPress={() => router.push('/modes/private')} />
          <CartoonButton title="ONLINE MATCH" subtitle="Ranked 1v1 • Battle Royale" variant="blue" onPress={() => router.push('/modes/online')} />
          <CartoonButton title="JOIN ROOM" subtitle="Enter Room Code" variant="secondary" onPress={() => router.push('/join')} />
          <TouchableOpacity onPress={() => router.push('/settings')} style={styles.simpleButton}>
              <Text style={styles.simpleButtonText}>SETTINGS</Text>
          </TouchableOpacity>
        </View>
      </View>


      {/* ვერსია app.json-იდან — ხელით განახლება აღარ სჭირდება */}
      <Text style={styles.footer}>v{Constants.expoConfig?.version ?? ''}</Text>
      

      {/* [PURCHASES DISABLED]
      <PremiumModal 
        visible={modalVisible} 
        onClose={() => setModalVisible(false)}
        onBuy={handleBuyReal}
      />
      */}

    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  
  // 📱 FIXED LAYOUT: Use percentage top or SafeArea considerations
  leftContainer: { 
    position: 'absolute', 
    top: Platform.OS === 'ios' ? 60 : 40, 
    left: 20, 
    zIndex: 10, 
    alignItems: 'center' 
  },
  
  vipBadgeContainer: {
    marginTop: 20,
    shadowColor: '#000', shadowOffset: {width:0, height:4}, shadowOpacity:0, elevation: 5
  },

  header: { marginBottom: 30, alignItems: 'center' },
  titleTop: { fontFamily: 'TitanOne_400Regular', fontSize: 55, color: '#FFFFFF', textShadowColor: '#000', textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 0, marginBottom: -15, zIndex: 2, letterSpacing: 2 },
  titleBottom: { fontFamily: 'TitanOne_400Regular', fontSize: 80, color: '#FFD700', textShadowColor: '#C77D00', textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 0, zIndex: 1, letterSpacing: 2 },
  
  premiumText: { textShadowColor: '#b9f2ff', textShadowRadius: 10 }, 
  premiumTextGold: { color: '#FFD700' },

  menuContainer: { width: '100%', maxWidth: 340 },
  menuContent: { gap: 5 }, 
  simpleButton: { marginTop: 15, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
  simpleButtonText: { color: 'rgba(88, 87, 87, 0.7)', fontWeight: 'bold', fontSize: 14, letterSpacing: 1, textDecorationLine: 'underline', top: -20, },
  footer: { position: 'absolute', bottom: 60, color: 'rgba(255,255,255,0.3)', fontSize: 12, fontWeight: 'bold' },
});