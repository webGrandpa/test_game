import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Alert, Keyboard, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';

export default function JoinRoom() {
  const router = useRouter();
  const [roomCode, setRoomCode] = useState('');

  const handleJoin = () => {
    // 👇 Close keyboard immediately
    Keyboard.dismiss();

    if (!roomCode || roomCode.length < 4) {
      Alert.alert("Invalid Code", "Please enter a 4-digit room code.");
      return;
    }
    // Convert to uppercase just in case
    const cleanCode = roomCode.toUpperCase().trim();
    router.push(`/lobby/${cleanCode}`);
  };

  return (
    <ScreenWrapper style={styles.container} variant="home">
      <Text style={styles.title}>ENTER CODE</Text>
      
      <TextInput
        style={styles.input}
        placeholder="ABCD"
        placeholderTextColor="#ccc"
        autoCapitalize="characters"
        maxLength={4}
        value={roomCode}
        onChangeText={setRoomCode}
      />

      <View style={styles.footer}>
        <CartoonButton title="JOIN GAME" onPress={handleJoin} />
        
        {/* 👇 BACK BUTTON ADDED */}
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backButtonText}>BACK TO MENU</Text>
        </TouchableOpacity>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  
  // Updated font to match your new style
  title: { 
    fontFamily: 'TitanOne_400Regular', 
    fontSize: 32, 
    color: 'white', 
    marginBottom: 20,
    textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: {width: 2, height: 2}, textShadowRadius: 5
  },
  
  input: {
    backgroundColor: 'white', width: 200, height: 80,
    borderRadius: 20, textAlign: 'center',
    fontSize: 40, fontWeight: 'bold', letterSpacing: 5,
    marginBottom: 40, color: '#333',
    borderWidth: 4, borderColor: '#FFD700',
    fontFamily: 'TitanOne_400Regular'
  },
  
  footer: { width: '100%', maxWidth: 300, alignItems: 'center' },

  // Back Button Styles
  backButton: { marginTop: 20, padding: 10 },
  backButtonText: { color: 'rgba(88, 87, 87, 0.7)', fontWeight: 'bold', fontSize: 14, letterSpacing: 1, textDecorationLine: 'underline', }
});