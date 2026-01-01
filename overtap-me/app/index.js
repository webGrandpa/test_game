import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { useRouter } from 'expo-router';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';

export default function Home() {
  const router = useRouter();

  const handleCreateRoom = () => {
    // Generate a random ID for now (logic comes later)
    const roomId = Math.floor(1000 + Math.random() * 9000); 
    router.push(`/lobby/${roomId}`);
  };

  const handleJoinRoom = () => {
    // Ideally this opens a modal input, for now we simulate joining room 1234
    router.push('/lobby/1234');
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
          title="Create Room" 
          onPress={handleCreateRoom} 
        />
        
        <CartoonButton 
          title="Join Room" 
          onPress={handleJoinRoom} 
        />
        
        <CartoonButton 
          title="Settings" 
          variant="danger" // Using the accent color for secondary actions
          onPress={() => console.log('Settings Pressed')} 
        />
      </View>

      <Text style={styles.footer}>v1.0.0 - Alpha</Text>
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
    fontStyle: 'italic', // Adds to the "Speed" feel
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
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    color: '#FFFFFF',
    opacity: 0.6,
    fontSize: 12,
  },
});