import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Image, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonButton from '../components/CartoonButton';
import { UserService } from '../services/UserService';

// 🖼️ ICON MAPPING (Make sure you create assets/images/stats/ folder)
const STAT_ICONS = {
  best:  require('../assets/images/stats/icon_best.png'),
  avg:   require('../assets/images/stats/icon_avg.png'),
  wins:  require('../assets/images/stats/icon_wins.png'),
  games: require('../assets/images/stats/icon_games.png'),
  // Fallback if you haven't generated them yet (remove these lines after generating)
  // best: { uri: 'https://img.icons8.com/3d-fluency/94/lightning-bolt.png' },
  // avg:  { uri: 'https://img.icons8.com/3d-fluency/94/target.png' },
  // wins: { uri: 'https://img.icons8.com/3d-fluency/94/trophy.png' },
  // games:{ uri: 'https://img.icons8.com/3d-fluency/94/controller.png' },
};

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [newName, setNewName] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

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
    }
  };

  if (!profile) return null;

  return (
    <ScreenWrapper style={styles.container} variant="home">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{flex:1}}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <Text style={styles.pageTitle}>MY PROFILE</Text>

          {/* 1. PLAYER CARD (Glassmorphism) */}
          <View style={styles.playerCard}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{profile.name.charAt(0).toUpperCase()}</Text>
            </View>
            
            <View style={styles.nameContainer}>
              <Text style={styles.label}>PLAYER NAME</Text>
              
              {isEditing ? (
                <View style={styles.editRow}>
                  <TextInput 
                    style={styles.input} 
                    value={newName} 
                    onChangeText={setNewName}
                    autoFocus
                    maxLength={12}
                  />
                  <CartoonButton 
                    title="OK" 
                    onPress={handleSaveName} 
                    style={{width: 70, height: 50, marginTop: 0}} 
                    textStyle={{fontSize: 16}}
                  />
                </View>
              ) : (
                <View style={styles.displayRow}>
                  <Text style={styles.nameText}>{profile.name}</Text>
                  <CartoonButton 
                    title="EDIT" 
                    variant="secondary"
                    onPress={() => setIsEditing(true)} 
                    style={{width: 70, height: 45, marginTop: -28}}
                    textStyle={{fontSize: 14}}
                  />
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
            <StatBox 
              title="BEST TAPS" 
              value={profile.bestScore} 
              icon={STAT_ICONS.best} 
              color="#FFD700" 
            />
            <StatBox 
              title="AVG TAPS" 
              value={profile.averageTaps} 
              icon={STAT_ICONS.avg} 
              color="#4FACFE" 
            />
            <StatBox 
              title="WINS" 
              value={profile.wins} 
              icon={STAT_ICONS.wins} 
              color="#4CD964" 
            />
            <StatBox 
              title="GAMES" 
              value={profile.gamesPlayed} 
              icon={STAT_ICONS.games} 
              color="#FF6B6B" 
            />
          </View>

          <View style={styles.footer}>
            <CartoonButton title="BACK" onPress={() => router.back()} variant="disabled" />
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

// 📦 Reusable Stat Box Component
function StatBox({ title, value, icon, color }) {
  return (
    <View style={[styles.statBox, { borderColor: color }]}>
       {/* Background Glow */}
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
  
  pageTitle: { 
    fontFamily: 'TitanOne_400Regular', 
    fontSize: 40, 
    color: 'white', 
    textAlign: 'center', 
    marginBottom: 20,
    textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: {width: 2, height: 2}, textShadowRadius: 5
  },
  
  // Player Card
  playerCard: { 
    backgroundColor: 'rgba(255,255,255,0.9)', 
    padding: 20, 
    borderRadius: 25, 
    marginBottom: 5, 
    flexDirection: 'row', 
    alignItems: 'center',
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.1, elevation: 5
  },
  avatarCircle: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFD700',
    justifyContent: 'center', alignItems: 'center', marginRight: 15,
    borderWidth: 3, borderColor: 'white', shadowColor: '#000', shadowOpacity: 0.2, elevation: 3
  },
  avatarText: { fontFamily: 'TitanOne_400Regular', fontSize: 30, color: 'white' },
  nameContainer: { flex: 1 },
  label: { color: '#888', fontWeight: 'bold', marginBottom: 5, fontSize: 10, letterSpacing: 1 },
  
  displayRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nameText: { fontFamily: 'TitanOne_400Regular', fontSize: 24, color: '#333' },
  
  editRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  input: { 
    flex: 1, backgroundColor: '#eee', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 15, 
    fontSize: 18, fontWeight: 'bold', color: '#333' 
  },

  // Stats Section
  statsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
  sectionTitle: { fontFamily: 'TitanOne_400Regular', color: 'white', fontSize: 20, marginRight: 10 },
  line: { flex: 1, height: 2, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 1 },
  
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 15 },
  
  // Individual Stat Box
  statBox: { 
    width: '47%', aspectRatio: 0.85, 
    backgroundColor: 'white', 
    borderRadius: 25, 
    justifyContent: 'space-between', alignItems: 'center',
    padding: 0, paddingBottom: 0,
    borderWidth: 3, 
    overflow: 'hidden',
    shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.2, elevation: 5
  },
  statGlow: {
    position: 'absolute', top: -50, left: 0, right: 0, height: 100, opacity: 0.1, borderRadius: 50
  },
  statIcon: { width: '60%', height: '40%', marginTop: 10 },
  statValue: { 
    fontFamily: 'TitanOne_400Regular', 
    fontSize: 32, 
    color: '#333',
    marginBottom: 5,
  },
  statLabelBadge: {
    width: '120%', paddingVertical: 8, alignItems: 'center', marginBottom: -2
  },
  statLabel: { 
    color: 'white', fontWeight: '900', fontSize: 12, letterSpacing: 1 
  },

  footer: { marginTop: 30 },
});