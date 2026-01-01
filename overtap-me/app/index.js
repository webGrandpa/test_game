import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';
// 👇 This connects Developer 1 (UI) to Developer 2 (Backend)
import { createRoom } from '../services/RoomService'; 

export default function Home() {
  const router = useRouter();
  // 👇 State to handle network delay (prevent double-taps)
  const [isLoading, setIsLoading] = useState(false);

  // 🔗 THE SYNC LOGIC
  const handleCreateRoom = async () => {
    if (isLoading) return; // Prevent spam clicking
    setIsCreating(true);

    try {
      // 1. Call Dev 2's Backend Function
      // We default to 'duel' mode for now, or you can add a picker later
      const newRoomId = await createRoom('duel'); 
      
      console.log("Room Created:", newRoomId);

      // 2. Navigate to Dev 1's Lobby Screen with REAL ID
      router.push(`/lobby/${newRoomId}`);
      
    } catch (error) {
      Alert.alert("Error", "Could not connect to Overtap Servers.");
      console.error(error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinRoom = () => {
    // Navigate to a dedicated Join Screen where they type the code
    router.push('/join'); 
  };

  return (
    <ScreenWrapper style={styles.container}>
      
      {/* Header / Logo Area */}
      <View style={styles.header}>
        <Text style={styles.title}>OVERTAP</Text>
        <Text style={styles.subtitle}>ME</Text>
      </View>

      {/* Menu Actions */}
      <View style={styles.menu}>
        <CartoonButton 
          title={isLoading ? "Creating..." : "Create Room"} 
          onPress={handleCreateRoom}
          disabled={isLoading} // Gray out if loading
        />
        
        <CartoonButton 
          title="Join Room" 
          onPress={handleJoinRoom} 
          disabled={isLoading}
        />
        
        <CartoonButton 
          title="Settings" 
          variant="danger" 
          onPress={() => router.push('/settings')} 
          disabled={isLoading}
        />
      </View>

      <Text style={styles.footer}>v0.1.0 - Dev Branch</Text>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  header: {
    marginBottom: 60,
    alignItems: 'center',
  },
  title: {
    fontSize: 42,
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 1,
    fontStyle: 'italic', 
  },
  subtitle: {
    fontSize: 48,
    fontWeight: '900',
    color: '#FFD700', // Gold Accent
    marginTop: -10,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 0,
  },
  menu: {
    width: '100%',
    maxWidth: 300,
    gap: 15, // 👇 Adds space between buttons automatically
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    color: '#FFFFFF',
    opacity: 0.6,
    fontSize: 12,
  },
});