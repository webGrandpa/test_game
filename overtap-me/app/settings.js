import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';
import { useRouter } from 'expo-router';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';
import SoundService from '../services/SoundService';

export default function SettingsScreen() {
  const router = useRouter();
  const [soundOn, setSoundOn] = useState(true);
  const [musicOn, setMusicOn] = useState(true); // 👈 New Music State
  const [hapticsOn, setHapticsOn] = useState(true);

  useEffect(() => {
    // Load current state from Service
    setSoundOn(SoundService.soundEnabled);
    setMusicOn(SoundService.musicEnabled);
    setHapticsOn(SoundService.hapticsEnabled);
  }, []);

  const toggleSound = async () => {
    const newState = await SoundService.toggleSound();
    setSoundOn(newState);
  };

  const toggleMusic = async () => {
    const newState = await SoundService.toggleMusic();
    setMusicOn(newState);
  };

  const toggleHaptics = async () => {
    const newState = await SoundService.toggleHaptics();
    setHapticsOn(newState);
  };

  return (
    <ScreenWrapper style={styles.container}>
      <Text style={styles.title}>SETTINGS</Text>

      <View style={styles.card}>
        
        {/* 1. MUSIC ROW */}
        <View style={styles.row}>
          <View>
            <Text style={styles.label}>BACKGROUND MUSIC</Text>
            <Text style={styles.subLabel}>{musicOn ? "Playing" : "Muted"}</Text>
          </View>
          <Switch 
            trackColor={{ false: "#767577", true: "#4CD964" }}
            thumbColor={"#f4f3f4"}
            onValueChange={toggleMusic}
            value={musicOn}
          />
        </View>

        <View style={styles.divider} />

        {/* 2. SOUND EFFECTS ROW */}
        <View style={styles.row}>
          <View>
            <Text style={styles.label}>SOUND EFFECTS</Text>
            <Text style={styles.subLabel}>{soundOn ? "On" : "Off"}</Text>
          </View>
          <Switch 
            trackColor={{ false: "#767577", true: "#4CD964" }}
            thumbColor={"#f4f3f4"}
            onValueChange={toggleSound}
            value={soundOn}
          />
        </View>

        <View style={styles.divider} />

        {/* 3. VIBRATION ROW */}
        <View style={styles.row}>
          <View>
            <Text style={styles.label}>VIBRATION</Text>
            <Text style={styles.subLabel}>{hapticsOn ? "On" : "Off"}</Text>
          </View>
          <Switch 
            trackColor={{ false: "#767577", true: "#4CD964" }}
            thumbColor={"#f4f3f4"}
            onValueChange={toggleHaptics}
            value={hapticsOn}
          />
        </View>

      </View>

      <View style={styles.footer}>
        <CartoonButton title="BACK" onPress={() => router.back()} />
        <Text style={styles.version}>v1.0.0 - Production Ready</Text>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 32, fontWeight: '900', color: 'white', textAlign: 'center', marginBottom: 30 },
  
  card: { backgroundColor: 'white', borderRadius: 20, padding: 20 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 10 },
  
  label: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  subLabel: { fontSize: 14, color: '#888' },

  footer: { marginTop: 'auto', alignItems: 'center', gap: 10 },
  version: { color: 'rgba(255,255,255,0.5)', fontSize: 12 }
});