import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Alert, Keyboard } from 'react-native';
import { useRouter } from 'expo-router';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';

export default function JoinRoom() {
  const router = useRouter();
  const [roomCode, setRoomCode] = useState('');

  const handleJoin = () => {
    // 👇 FIX: Close keyboard immediately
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
    <ScreenWrapper style={styles.container}>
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
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { fontSize: 32, fontWeight: '900', color: 'white', marginBottom: 20 },
  input: {
    backgroundColor: 'white', width: 200, height: 80,
    borderRadius: 20, textAlign: 'center',
    fontSize: 40, fontWeight: 'bold', letterSpacing: 5,
    marginBottom: 40, color: '#333',
    borderWidth: 4, borderColor: '#FFD700'
  },
  footer: { width: '100%', maxWidth: 300 }
});