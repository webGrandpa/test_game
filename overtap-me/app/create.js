import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform, ScrollView, Keyboard } from 'react-native';
import { useRouter } from 'expo-router';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';
import RoomService from '../services/RoomService'; 

export default function CreateRoom() {
  const router = useRouter();
  const [selectedMode, setSelectedMode] = useState('duel'); 
  const [billAmount, setBillAmount] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (isCreating) return;
    
    // 👇 FIX: Close keyboard so it doesn't get stuck open
    Keyboard.dismiss(); 

    // Validation
    if (selectedMode === 'bill_split' && (!billAmount || parseFloat(billAmount) <= 0)) {
      Alert.alert("Missing Amount", "Please enter the total bill amount.");
      return;
    }

    setIsCreating(true);

    try {
      const roomId = await RoomService.createRoom(selectedMode, billAmount);
      router.replace(`/lobby/${roomId}`);
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Could not create room.");
      setIsCreating(false);
    }
  };

  const ModeCard = ({ mode, title, emoji, subtitle }) => {
    const isSelected = selectedMode === mode;
    return (
      <TouchableOpacity 
        activeOpacity={0.9}
        onPress={() => setSelectedMode(mode)}
        style={[styles.card, isSelected ? styles.cardSelected : styles.cardInactive]}
      >
        <Text style={styles.cardEmoji}>{emoji}</Text>
        <Text style={[styles.cardTitle, isSelected && styles.textSelected]}>{title}</Text>
        <Text style={styles.cardSubtitle}>{subtitle}</Text>
        {isSelected && <View style={styles.checkMark}><Text style={styles.checkText}>✓</Text></View>}
      </TouchableOpacity>
    );
  };

  return (
    <ScreenWrapper>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          
          <View style={styles.header}>
            <Text style={styles.title}>SELECT MODE</Text>
          </View>

          {/* MODE CARDS */}
          <View style={styles.grid}>
            {/* 1. DUEL */}
            <ModeCard 
              mode="duel" 
              title="DUEL" 
              emoji="⚔️" 
              subtitle="1 vs 1"
            />
            {/* 2. PARTY */}
            <ModeCard 
              mode="party" 
              title="PARTY" 
              emoji="🎉" 
              subtitle="30+ Players"
            />
          </View>

          {/* 3. BILL SPLIT (Full Width) */}
          <View style={styles.fullWidthCard}>
             <ModeCard 
              mode="bill_split" 
              title="BILL SPLIT" 
              emoji="🧾" 
              subtitle="Loser Pays"
            />
          </View>

          {selectedMode === 'bill_split' && (
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>TOTAL AMOUNT ($)</Text>
              <TextInput
                style={styles.input}
                placeholder="0.00"
                placeholderTextColor="rgba(0,0,0,0.3)"
                keyboardType="numeric"
                value={billAmount}
                onChangeText={setBillAmount}
              />
            </View>
          )}

          <View style={styles.footer}>
            <CartoonButton 
              title={isCreating ? "CREATING..." : "CREATE ROOM"} 
              onPress={handleCreate}
              style={{ opacity: isCreating ? 0.7 : 1 }}
            />
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: { flexGrow: 1, padding: 20, justifyContent: 'center' },
  header: { alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 28, fontWeight: '900', color: '#FFFFFF' },
  
  grid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  fullWidthCard: { marginBottom: 30 },

  card: { width: '48%', backgroundColor: '#FFFFFF', borderRadius: 20, padding: 15, alignItems: 'center', justifyContent: 'center', height: 140, borderWidth: 4, borderColor: 'transparent' },
  cardInactive: { opacity: 0.8 },
  cardSelected: { borderColor: '#FFD700', transform: [{ scale: 1.02 }], opacity: 1 },
  
  cardEmoji: { fontSize: 32, marginBottom: 5 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  cardSubtitle: { fontSize: 12, color: '#888', fontWeight: '600' },
  textSelected: { color: '#000' },
  
  checkMark: { position: 'absolute', top: 10, right: 10, backgroundColor: '#FFD700', width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  checkText: { color: '#FFF', fontWeight: 'bold' },

  inputContainer: { marginBottom: 30, width: '100%', alignItems: 'center' },
  inputLabel: { color: '#FFFFFF', fontWeight: 'bold', marginBottom: 10 },
  input: { backgroundColor: '#FFFFFF', width: '80%', height: 60, borderRadius: 30, textAlign: 'center', fontSize: 24, fontWeight: 'bold', color: '#333', borderWidth: 3, borderColor: '#4FACFE' },
  footer: { marginTop: 'auto' },
});