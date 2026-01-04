import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Image, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenWrapper from '../../components/ScreenWrapper';
import CartoonButton from '../../components/CartoonButton';
import MatchmakingService from '../../services/MatchmakingService'; 
import ModeLoader from '../../components/ModeLoader'; 

const MODE_ICONS = {
  online_duel:   require('../../assets/images/modes/mode_online_1v1.png'),
  online_royale: require('../../assets/images/modes/mode_royale.png'),
};

export default function OnlineModeScreen() {
  const router = useRouter();
  const [selectedMode, setSelectedMode] = useState('online_duel'); 
  const [isCreating, setIsCreating] = useState(false);

  const handleMatchmaking = async () => {
    if (isCreating) return;
    setIsCreating(true); 

    try {
      const name = await AsyncStorage.getItem('userName') || 'Unknown';
      const roomId = await MatchmakingService.findOrCreateMatch(name, selectedMode);
      router.replace(`/lobby/${roomId}`);
    } catch (error) {
      setIsCreating(false);
      Alert.alert("Error", "Could not find a match. Try again.");
    }
  };

  return (
    <ScreenWrapper variant="blue"> 
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        <Text style={styles.headerTitle}>ONLINE ARENA</Text>

        {/* 1. SELECTION CARDS */}
        <View style={styles.glassContainer}>
          <Text style={styles.sectionLabel}>SELECT COMPETITION</Text>
          <View style={styles.grid}>
            <ModeCard 
              mode="online_duel" title="1 vs 1" icon={MODE_ICONS.online_duel} subtitle="Ranked Match" 
              selectedMode={selectedMode} onSelect={setSelectedMode} 
            />
            <ModeCard 
              mode="online_royale" title="ROYALE" icon={MODE_ICONS.online_royale} subtitle="10 Players" 
              selectedMode={selectedMode} onSelect={setSelectedMode} 
            />
          </View>
        </View>

        {/* 2. INFO TEXT */}
        <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>
                {selectedMode === 'online_duel' ? "RANKED DUEL" : "BATTLE ROYALE"}
            </Text>
            <Text style={styles.infoText}>
                {selectedMode === 'online_duel' 
                    ? "Face off against one random opponent. Winner takes +25 Rank Points."
                    : "Chaos mode! 10 players enter, only 1 survives. Winner takes +100 Rank Points."}
            </Text>
        </View>

        {/* 3. FOOTER ACTIONS */}
        <View style={styles.footer}>
          {/* Main Action */}
          <CartoonButton 
            title={isCreating ? "SEARCHING..." : "FIND MATCH"} 
            variant="blue"
            onPress={handleMatchmaking}
            style={{ opacity: isCreating ? 0.7 : 1 }}
          />
          
          {/* 👇 HERE IS THE BACK BUTTON YOU ASKED FOR */}
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Text style={styles.backButtonText}>BACK TO MENU</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
      <ModeLoader visible={isCreating} mode={selectedMode} message="SEARCHING FOR OPPONENTS..." />
    </ScreenWrapper>
  );
}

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
  scrollContent: { padding: 15, paddingBottom: 30, flexGrow: 1, justifyContent: 'center' },
  headerTitle: { fontFamily: 'TitanOne_400Regular', fontSize: 36, color: 'white', textAlign: 'center', marginBottom: 20, textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: {width: 2, height: 2}, textShadowRadius: 5 },
  glassContainer: { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 24, padding: 15, marginBottom: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  sectionLabel: { fontFamily: 'TitanOne_400Regular', color:'rgba(255,255,255,0.6)', fontSize: 14, marginBottom: 10, textAlign: 'center', letterSpacing: 1 },
  grid: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  card: { flex: 1, backgroundColor: 'white', borderRadius: 20, padding: 10, alignItems: 'center', justifyContent: 'center', minHeight: 140, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  cardSelected: { backgroundColor: 'white', transform: [{scale: 1.05}], borderWidth: 4, borderColor: '#007AFF' },
  cardIcon: { width: 120, height: 120, marginTop: -25, marginBottom: -25 }, 
  cardTextContainer: { alignItems: 'center', marginTop: 10 },
  cardTitle: { fontFamily: 'TitanOne_400Regular', fontSize: 14, color: '#444', textAlign: 'center' },
  textSelected: { color: '#007AFF' },
  cardSubtitle: { fontSize: 11, color: '#888', fontWeight: '600', textAlign: 'center', marginTop: 2 },
  checkRing: { position: 'absolute', top: 8, right: 8, width: 14, height: 14, borderRadius: 7, backgroundColor: '#007AFF' },
  infoBox: { backgroundColor: 'rgba(0,0,0,0.2)', padding: 15, borderRadius: 15, marginBottom: 30 },
  infoTitle: { color: 'white', fontWeight: 'bold', marginBottom: 5, fontSize: 16 },
  infoText: { color: 'rgba(255,255,255,0.8)', fontSize: 14, lineHeight: 20 },
  footer: { marginTop: 'auto', width: '100%', alignItems: 'center' },
  
  backButton: { marginTop: 20, padding: 10 },
  backButtonText: { color: 'rgba(88, 87, 87, 0.7)', fontWeight: 'bold', fontSize: 14, letterSpacing: 1, textDecorationLine: 'underline', top: -20, }


});