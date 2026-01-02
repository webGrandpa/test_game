import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenWrapper from '../../components/ScreenWrapper';
import RoomService from '../../services/RoomService';

export default function GameScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  
  const [timeLeft, setTimeLeft] = useState(10); // 10 Second Game
  const [myScore, setMyScore] = useState(0);
  const [playerId, setPlayerId] = useState(null);
  const [isGameActive, setIsGameActive] = useState(true);

  // 1. Get User ID & Start Timer
  useEffect(() => {
    const initGame = async () => {
      const storedId = await AsyncStorage.getItem('currentUserId');
      if (!storedId) {
        Alert.alert("Error", "Player ID not found. Returning to Home.");
        router.replace('/');
        return;
      }
      setPlayerId(storedId);
    };
    initGame();

    // Timer Logic
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          endGame();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const endGame = () => {
    setIsGameActive(false);
    // Navigate to results after a short delay
    setTimeout(() => {
      router.replace(`/results/${id}`);
    }, 1000);
  };

  const handleTap = () => {
    if (!isGameActive || !playerId) return;
    
    // 1. Update Local UI (Instant feedback)
    setMyScore(prev => prev + 1);
    
    // 2. Sync with Firebase
    RoomService.incrementScore(id, playerId);
  };

  return (
    <ScreenWrapper style={styles.container}>
      {/* Timer Header */}
      <View style={styles.header}>
        <Text style={styles.timerLabel}>TIME LEFT</Text>
        <Text style={[styles.timer, { color: timeLeft < 4 ? '#FF6B6B' : 'white' }]}>
          {timeLeft}
        </Text>
      </View>

      {/* The Big Tap Button */}
      <View style={styles.gameArea}>
        <TouchableOpacity 
          activeOpacity={0.8}
          onPress={handleTap}
          style={styles.tapButton}
          disabled={!isGameActive}
        >
          <View style={styles.tapButtonInner}>
            <Text style={styles.tapText}>TAP!</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Score Footer */}
      <View style={styles.footer}>
        <Text style={styles.scoreLabel}>YOUR SCORE</Text>
        <Text style={styles.score}>{myScore}</Text>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  header: { alignItems: 'center', marginTop: 20 },
  timerLabel: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  timer: { fontSize: 80, fontWeight: '900', color: 'white' },
  
  gameArea: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  tapButton: {
    width: 280, height: 280,
    backgroundColor: '#FFD700', // Gold
    borderRadius: 140, // Circle
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3, shadowRadius: 0, elevation: 10,
  },
  tapButtonInner: {
    width: 250, height: 250,
    borderRadius: 125,
    borderWidth: 5, borderColor: '#FFF',
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#FFC800', // Slightly darker gold
  },
  tapText: { fontSize: 50, fontWeight: '900', color: 'white', fontStyle: 'italic' },

  footer: { alignItems: 'center', marginBottom: 40 },
  scoreLabel: { color: 'white', fontSize: 20, fontWeight: 'bold' },
  score: { fontSize: 60, fontWeight: '900', color: 'white' },
});