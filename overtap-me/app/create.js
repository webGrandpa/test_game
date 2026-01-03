import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform, ScrollView, Keyboard, Image } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';
import RoomService from '../services/RoomService'; 
import MatchmakingService from '../services/MatchmakingService'; 
import ModeLoader from '../components/ModeLoader'; 

// 🖼️ ICON MAPPING
const MODE_ICONS = {
  online_duel:   require('../assets/images/modes/mode_online_1v1.png'),
  online_royale: require('../assets/images/modes/mode_royale.png'),
  duel:          require('../assets/images/modes/mode_private_duel.png'),
  party:         require('../assets/images/modes/mode_party.png'),
  bill_split:    require('../assets/images/modes/mode_bill.png'),
};

const SUGGESTIONS = ["Clean Room 🧹", "Wash Dishes 🍽️", "Coffee ☕", "Buy Lunch 🍔", "20 Pushups 💪", "Trash 🗑️"];

export default function CreateRoom() {
  const router = useRouter();
  const [selectedMode, setSelectedMode] = useState('duel'); 
  const [billAmount, setBillAmount] = useState('');
  const [customStake, setCustomStake] = useState(''); 
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (isCreating) return;
    Keyboard.dismiss(); 
    if (selectedMode === 'bill_split' && (!billAmount || parseFloat(billAmount) <= 0)) {
      Alert.alert("Missing Amount", "Please enter the total bill amount.");
      return;
    }
    let finalStake = customStake;
    if ((selectedMode === 'duel' || selectedMode === 'party') && !finalStake) {
      finalStake = "Bragging Rights"; 
    }

    setIsCreating(true); 

    try {
      const name = await AsyncStorage.getItem('userName') || 'Unknown';
      let roomId;
      if (selectedMode === 'online_duel' || selectedMode === 'online_royale') {
         roomId = await MatchmakingService.findOrCreateMatch(name, selectedMode);
      } else {
         roomId = await RoomService.createRoom(selectedMode, billAmount, finalStake);
      }
      router.replace(`/lobby/${roomId}`);
    } catch (error) {
      setIsCreating(false);
      Alert.alert("Error", "Could not create room.");
    }
  };

  return (
    <ScreenWrapper variant="home">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <Text style={styles.headerTitle}>SELECT MODE</Text>

          <View style={styles.glassContainer}>
            <Text style={styles.sectionLabel}>ONLINE MATCHMAKING</Text>
            <View style={styles.grid}>
              <ModeCard 
                mode="online_duel" title="1 vs 1" icon={MODE_ICONS.online_duel} subtitle="Quick Match" 
                selectedMode={selectedMode} onSelect={setSelectedMode} 
              />
              <ModeCard 
                mode="online_royale" title="ROYALE" icon={MODE_ICONS.online_royale} subtitle="10 Players" 
                selectedMode={selectedMode} onSelect={setSelectedMode} 
              />
            </View>

            <Text style={styles.sectionLabel}>PRIVATE ROOMS</Text>
            <View style={styles.grid}>
              <ModeCard 
                mode="duel" title="DUEL" icon={MODE_ICONS.duel} subtitle="Private 1v1" 
                selectedMode={selectedMode} onSelect={setSelectedMode} 
              />
              <ModeCard 
                mode="party" title="PARTY" icon={MODE_ICONS.party} subtitle="Group Fun" 
                selectedMode={selectedMode} onSelect={setSelectedMode} 
              />
            </View>
            <View style={{marginTop: 8}}>
              <ModeCard 
                mode="bill_split" title="BILL SPLIT" icon={MODE_ICONS.bill_split} subtitle="Loser Pays" 
                selectedMode={selectedMode} onSelect={setSelectedMode} 
              />
            </View>
          </View>

          {/* STAKE INPUT */}
          {(selectedMode === 'duel' || selectedMode === 'party') && (
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>WHAT IS THE STAKE?</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Loser buys dinner..."
                placeholderTextColor="#999999ff"
                value={customStake}
                onChangeText={setCustomStake}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow}>
                {SUGGESTIONS.map((hint, i) => (
                  <TouchableOpacity key={i} style={styles.chip} onPress={() => setCustomStake(hint)}>
                    <Text style={styles.chipText}>{hint}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* MONEY INPUT */}
          {selectedMode === 'bill_split' && (
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>TOTAL AMOUNT ($)</Text>
              <TextInput
                style={styles.moneyInput}
                placeholder="0.00"
                placeholderTextColor="#ccc"
                keyboardType="numeric"
                value={billAmount}
                onChangeText={setBillAmount}
              />
            </View>
          )}

          <View style={styles.footer}>
            <CartoonButton 
              title={isCreating ? "LOADING..." : (selectedMode.startsWith('online') ? "FIND MATCH" : "CREATE ROOM")} 
              onPress={handleCreate}
              style={{ opacity: isCreating ? 0.7 : 1 }}
            />
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                <Text style={styles.backButtonText}>BACK TO MENU</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>

      <ModeLoader 
         visible={isCreating} 
         mode={selectedMode} 
         message={selectedMode.startsWith('online') ? "SEARCHING" : "CREATING"}
       />

    </ScreenWrapper>
  );
}

// ✅ MOVED OUTSIDE: This prevents the "Flash/Refresh" issue
const ModeCard = ({ mode, title, icon, subtitle, selectedMode, onSelect }) => {
  const isSelected = selectedMode === mode;
  return (
    <TouchableOpacity 
      activeOpacity={0.9}
      onPress={() => onSelect(mode)}
      style={[styles.card, isSelected && styles.cardSelected]}
    >
      <Image source={icon} style={styles.cardIcon} resizeMode="contain" />
      <View style={styles.cardTextContainer}>
          <Text style={[styles.cardTitle, isSelected && styles.textSelected]}>{title}</Text>
          <Text style={styles.cardSubtitle}>{subtitle}</Text>
      </View>
      {isSelected && <View style={styles.checkRing} />}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  scrollContent: { 
    padding: 15, 
    paddingBottom: 30 
  },
  headerTitle: { 
    fontFamily: 'TitanOne_400Regular', 
    fontSize: 32, color: 'rgba(224, 154, 24, 1)', textAlign: 'center', 
    marginBottom: 15, 
    textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: {width: 2, height: 2}, textShadowRadius: 5
  },

  glassContainer: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 24, 
    padding: 12, 
    marginBottom: 15, 
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)'
  },
  sectionLabel: { 
    fontFamily: 'TitanOne_400Regular', 
    color:'rgba(255,255,255,0.5)', fontSize: 14, 
    marginBottom: 8, 
    marginTop: 5, letterSpacing: 1 
  },

  grid: { 
    flexDirection: 'row', justifyContent: 'space-between', 
    gap: 8 
  },
  
  // Card Styling
  card: { 
    flex: 1, backgroundColor: 'rgba(255,255,255,0.5)', borderRadius: 20, 
    padding: 8, 
    alignItems: 'center', justifyContent: 'center', 
    minHeight: 50, 
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3
  },
  cardSelected: { 
    backgroundColor: 'rgba(255,255,255,0.7)', 
    transform: [{scale: 1.02}],
    borderWidth: 3, borderColor: '#FFD700'
  },
  cardIcon: { 
    width: 150, height: 150, 
    marginTop: -35,
    marginBottom: -35, 
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.2, shadowRadius: 4,
  }, 
  cardTextContainer: { alignItems: 'center', marginTop: 10, marginBottom: 5 },
  cardTitle: { fontFamily: 'TitanOne_400Regular', fontSize: 13, color: '#444', textAlign: 'center' },
  textSelected: { color: '#000' },
  cardSubtitle: { fontSize: 10, color: '#888', fontWeight: '600', textAlign: 'center', marginTop: 2 },
  
  checkRing: { position: 'absolute', top: 6, right: 6, width: 12, height: 12, borderRadius: 6, backgroundColor: '#FFD700' },

  // Inputs
  inputContainer: { 
    marginBottom: 15, 
    alignItems: 'center' 
  },
  inputLabel: { 
    fontFamily: 'TitanOne_400Regular',
    color: 'white', fontSize: 16, marginBottom: 8, 
    textShadowColor: 'black', textShadowRadius: 2 
  },
  
  textInput: { 
    backgroundColor: 'white', width: '100%', height: 55, borderRadius: 27.5, 
    paddingHorizontal: 25, fontSize: 18, fontWeight: '600', color: '#333',
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5, elevation: 5
  },
  moneyInput: { 
    backgroundColor: 'white', width: 200, height: 70, borderRadius: 35, 
    textAlign: 'center', fontSize: 32, fontWeight: '900', color: '#4FACFE',
    borderWidth: 4, borderColor: '#4FACFE', fontFamily: 'TitanOne_400Regular'
  },

  chipsRow: { marginTop: 12, height: 40 },
  chip: { 
    backgroundColor: 'rgba(0,0,0,0.4)', paddingHorizontal: 16, paddingVertical: 8, 
    borderRadius: 20, marginRight: 8 
  },
  chipText: { color: 'white', fontWeight: 'bold', fontSize: 13 },

  footer: { marginTop: 5, width: '100%', alignItems: 'center' },
  backButton: { marginTop: 12, padding: 10 },
  backButtonText: { color: 'rgba(52, 29, 179, 0.7)', fontWeight: 'bold', fontSize: 12 }
});