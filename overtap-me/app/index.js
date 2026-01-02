import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const checkUser = async () => {
      const storedName = await AsyncStorage.getItem('userName');
      if (!storedName) {
        const randomName = `Player${Math.floor(Math.random() * 1000)}`;
        await AsyncStorage.setItem('userName', randomName);
      }
    };
    checkUser();
  }, []);

  const handleCreateRoom = () => {
    // Navigate to the "Select Mode" screen
    router.push('/create'); 
  };

  const handleJoinRoom = () => {
    router.push('/join'); 
  };

  return (
    <ScreenWrapper style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>OVERTAP</Text>
        <Text style={styles.subtitle}>ME</Text>
      </View>

      <View style={styles.menu}>
        <CartoonButton 
          title="CREATE ROOM" 
          onPress={handleCreateRoom}
        />
        
        <CartoonButton 
          title="JOIN ROOM" 
          onPress={handleJoinRoom} 
        />
        
        <CartoonButton 
          title="SETTINGS" 
          variant="danger" 
          onPress={() => Alert.alert("Coming Soon", "Sound & Name settings here.")} 
        />
      </View>

      <Text style={styles.footer}>v0.2.0 - Beta</Text>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  header: { marginBottom: 60, alignItems: 'center' },
  title: { fontSize: 42, fontWeight: '900', color: '#FFFFFF', fontStyle: 'italic' },
  subtitle: { fontSize: 48, fontWeight: '900', color: '#FFD700', marginTop: -10 },
  menu: { width: '100%', maxWidth: 300, gap: 15 },
  footer: { position: 'absolute', bottom: 20, color: '#FFFFFF', opacity: 0.6, fontSize: 12 },
});