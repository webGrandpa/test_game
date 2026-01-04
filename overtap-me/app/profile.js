import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Image, KeyboardAvoidingView, Platform, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';
import CartoonIcon from '../components/CartoonIcon'; 
import { UserService } from '../services/UserService';
import PremiumService from '../services/PremiumService'; // 👈 Import Premium Service

// 🖼️ ICON MAPPING
const STAT_ICONS = {
  best:  require('../assets/images/stats/icon_best.png'),
  avg:   require('../assets/images/stats/icon_avg.png'),
  wins:  require('../assets/images/stats/icon_wins.png'),
  games: require('../assets/images/stats/icon_games.png'),
};

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [newName, setNewName] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    loadProfile();
    checkPremium();
  }, []);

  const checkPremium = async () => {
    const status = await PremiumService.isPremium();
    setIsPremium(status);
  };

  const loadProfile = async () => {
    const data = await UserService.getProfile(); 
    setProfile(data);
    setNewName(data.name);
  };

  const handleSaveName = async () => {
    if (newName.trim().length > 0) {
      await UserService.updateName(newName.trim());
      setIsEditing(false);
      loadProfile(); 
    } else {
      Alert.alert("Error", "Name cannot be empty");
    }
  };

  if (!profile) return null;

  return (
    <ScreenWrapper style={styles.container} variant="home">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{flex:1}}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <Text style={styles.pageTitle}>MY PROFILE</Text>

          {/* 1. PLAYER CARD */}
          <View style={[styles.playerCard, isPremium && styles.premiumCard]}>
            
            {/* 👤 AVATAR */}
            <View style={styles.avatarContainer}>
              <CartoonIcon 
                text={profile.name.charAt(0)} 
                size={70} 
                color={isPremium ? "#FFD700" : "#4FACFE"} // Gold if Premium, Blue if Free
                isPremium={isPremium} // 👈 Shows Crown & Diamond Border
              />
            </View>
            
            <View style={styles.nameContainer}>
              <Text style={styles.label}>{isPremium ? "LEGENDARY MEMBER" : "PLAYER NAME"}</Text>
              
              {isEditing ? (
                // ✏️ EDIT MODE
                <View style={styles.editRow}>
                  <TextInput 
                    style={styles.input} 
                    value={newName} 
                    onChangeText={setNewName}
                    autoFocus
                    maxLength={12}
                  />
                  <TouchableOpacity onPress={handleSaveName} style={styles.smallIconBtn}>
                     <Ionicons name="checkmark-circle" size={32} color="#4CD964" />
                  </TouchableOpacity>
                </View>
              ) : (
                // 👀 VIEW MODE
                <View style={styles.displayRow}>
                  <Text style={[styles.nameText, isPremium && styles.premiumNameText]} numberOfLines={1}>
                    {profile.name}
                  </Text>
                  
                  {/* 👇 NEW SMALL EDIT BUTTON */}
                  <TouchableOpacity onPress={() => setIsEditing(true)} style={styles.smallIconBtn}>
                     <Ionicons name="pencil-sharp" size={24} color="#999" />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {/* 2. STATS GRID */}
          <View style={styles.statsHeader}>
            <Text style={styles.sectionTitle}>CAREER STATS</Text>
            <View style={styles.line} />
          </View>
          
          <View style={styles.grid}>
            <StatBox title="BEST TAPS" value={profile.bestScore || 0} icon={STAT_ICONS.best} color="#FFD700" />
            <StatBox title="AVG TAPS" value={profile.averageTaps || 0} icon={STAT_ICONS.avg} color="#4FACFE" />
            <StatBox title="WINS" value={profile.wins || 0} icon={STAT_ICONS.wins} color="#4CD964" />
            <StatBox title="GAMES" value={profile.gamesPlayed || 0} icon={STAT_ICONS.games} color="#FF6B6B" />
          </View>

          <View style={styles.footer}>
            <CartoonButton title="BACK" onPress={() => router.back()} variant="disabled" />
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

function StatBox({ title, value, icon, color }) {
  return (
    <View style={[styles.statBox, { borderColor: color }]}>
       <View style={[styles.statGlow, { backgroundColor: color }]} />
       <Image source={icon} style={styles.statIcon} resizeMode="contain" />
       <Text style={styles.statValue}>{value}</Text>
       <View style={[styles.statLabelBadge, { backgroundColor: color }]}>
          <Text style={styles.statLabel}>{title}</Text>
       </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 50 },
  
  pageTitle: { fontFamily: 'TitanOne_400Regular', fontSize: 40, color: 'white', textAlign: 'center', marginBottom: 20, textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: {width: 2, height: 2}, textShadowRadius: 5 },
  
  // Player Card
  playerCard: { backgroundColor: 'rgba(255,255,255,0.95)', padding: 15, borderRadius: 25, marginBottom: 20, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.1, elevation: 5 },
  premiumCard: { borderWidth: 3, borderColor: '#FFD700' }, // Gold border for whole card
  
  avatarContainer: { marginRight: 15 },
  
  nameContainer: { flex: 1, justifyContent: 'center' },
  label: { color: '#888', fontWeight: 'bold', marginBottom: 4, fontSize: 10, letterSpacing: 1 },
  
  displayRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 40 },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 40 },
  
  nameText: { flex: 1, fontFamily: 'TitanOne_400Regular', fontSize: 24, color: '#333', marginRight: 10 },
  premiumNameText: { color: '#C77D00' }, // Gold text

  input: { flex: 1, backgroundColor: '#eee', borderRadius: 8, height: 40, paddingHorizontal: 10, fontSize: 18, fontWeight: 'bold', color: '#333' },

  // New Small Edit Button
  smallIconBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f0f0', borderRadius: 20 },

  // Stats
  statsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  sectionTitle: { fontFamily: 'TitanOne_400Regular', color: 'white', fontSize: 20, marginRight: 10 },
  line: { flex: 1, height: 2, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 1 },
  
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  
  statBox: { width: '47%', aspectRatio: 0.85, backgroundColor: 'white', borderRadius: 25, justifyContent: 'space-between', alignItems: 'center', padding: 0, paddingBottom: 0, borderWidth: 3, overflow: 'hidden', shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.2, elevation: 5 },
  statGlow: { position: 'absolute', top: -50, left: 0, right: 0, height: 100, opacity: 0.1, borderRadius: 50 },
  statIcon: { width: '50%', height: '40%', marginTop: 10 },
  statValue: { fontFamily: 'TitanOne_400Regular', fontSize: 32, color: '#333', marginBottom: 5 },
  statLabelBadge: { width: '120%', paddingVertical: 8, alignItems: 'center', marginBottom: -2 },
  statLabel: { color: 'white', fontWeight: '900', fontSize: 11, letterSpacing: 1 },

  footer: { marginTop: 30 },
});