import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity, Image, Platform } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';
import CartoonIcon from '../components/CartoonIcon';
import SoundService from '../services/SoundService';
import { STORAGE_KEYS } from '../constants/StorageKeys';
import { COLORS, FONTS } from '../constants/theme';
import { t } from '../utils/i18n';

export default function Home() {
  const router = useRouter();
  const [floatAnim] = useState(() => new Animated.Value(0));
  const [userName, setUserName] = useState('');

  // 🔄 RELOAD DATA WHENEVER SCREEN IS FOCUSED
  useFocusEffect(
    useCallback(() => {
      const fetchData = async () => {
        let storedName = await AsyncStorage.getItem(STORAGE_KEYS.USER_NAME);
        if (!storedName) {
          storedName = `Player${Math.floor(Math.random() * 1000)}`;
          await AsyncStorage.setItem(STORAGE_KEYS.USER_NAME, storedName);
        }
        setUserName(storedName);
      };

      fetchData();
      SoundService.init();
    }, [])
  );

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -15, duration: 2000, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 1500, useNativeDriver: true })
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  return (
    <ScreenWrapper variant="home" style={styles.container}>

      {/* 👤 PROFILE + 🏆 LEADERBOARD (Top Left) */}
      <View style={styles.leftContainer}>
        <CartoonIcon
          text={userName ? userName.charAt(0) : '?'}
          size={60}
          onPress={() => router.push('/profile')}
          accessibilityLabel={t('home.a11yProfile')}
        />

        <TouchableOpacity
          style={styles.leaderboardButton}
          activeOpacity={0.8}
          onPress={() => router.push('/leaderboard')}
          accessibilityRole="button"
          accessibilityLabel={t('home.a11yLeaderboard')}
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
        <Text style={styles.titleTop}>OVERTAP</Text>
        <Text style={styles.titleBottom}>ME</Text>
      </Animated.View>

      <View style={styles.menuContainer}>
        <View style={styles.menuContent}>
          <CartoonButton title={t('home.createRoom')} subtitle={t('home.createRoomSub')} variant="primary" onPress={() => router.push('/modes/private')} />
          <CartoonButton title={t('home.onlineMatch')} subtitle={t('home.onlineMatchSub')} variant="blue" onPress={() => router.push('/modes/online')} />
          <CartoonButton title={t('home.joinRoom')} subtitle={t('home.joinRoomSub')} variant="secondary" onPress={() => router.push('/join')} />
          <TouchableOpacity
            onPress={() => router.push('/settings')}
            style={styles.simpleButton}
            accessibilityRole="button"
            accessibilityLabel={t('home.settings')}
          >
            <Text style={styles.simpleButtonText}>{t('home.settings')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ვერსია app.json-იდან — ხელით განახლება არ სჭირდება */}
      <Text style={styles.footer}>v{Constants.expoConfig?.version ?? ''}</Text>

    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },

  leftContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 20,
    zIndex: 10,
    alignItems: 'center'
  },

  leaderboardButton: {
    marginTop: 20,
  },

  header: { marginBottom: 30, alignItems: 'center' },
  titleTop: { fontFamily: FONTS.title, fontSize: 55, color: COLORS.white, textShadowColor: '#000', textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 0, marginBottom: -15, zIndex: 2, letterSpacing: 2 },
  titleBottom: { fontFamily: FONTS.title, fontSize: 80, color: COLORS.gold, textShadowColor: COLORS.goldShadow, textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 0, zIndex: 1, letterSpacing: 2 },

  menuContainer: { width: '100%', maxWidth: 340 },
  menuContent: { gap: 5 },
  simpleButton: { marginTop: -5, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
  simpleButtonText: { color: 'rgba(88, 87, 87, 0.7)', fontWeight: 'bold', fontSize: 14, letterSpacing: 1, textDecorationLine: 'underline' },
  footer: { position: 'absolute', bottom: 60, color: COLORS.whiteFaint, fontSize: 12, fontWeight: 'bold' },
});
