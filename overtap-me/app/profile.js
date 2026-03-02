import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Image, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import ScreenWrapper from '../components/ScreenWrapper';
import CartoonIcon from '../components/CartoonIcon'; 
import { UserService } from '../services/UserService';
// [PURCHASES DISABLED]
// import PremiumService from '../services/PremiumService';
import { useAlert } from '../context/AlertContext';

// 🖼️ ICON MAPPING
const STAT_ICONS = {
  best:  require('../assets/images/stats/icon_best.png'),
  avg:   require('../assets/images/stats/icon_avg.png'),
  wins:  require('../assets/images/stats/icon_wins.png'),
  games: require('../assets/images/stats/icon_games.png'),
};

export default function ProfileScreen() {
  const router = useRouter();
  const { showAlert } = useAlert();
  const [profile, setProfile] = useState(null);
  const [newName, setNewName] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  // [PURCHASES DISABLED]
  // const [isPremium, setIsPremium] = useState(false);
  const isPremium = false;

  useEffect(() => {
    loadProfile();
    // [PURCHASES DISABLED]
    // checkPremium();
  }, []);

  // const checkPremium = async () => {
  //   const status = await PremiumService.isPremium();
  //   setIsPremium(status);
  // };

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
      showAlert("Error", "Name cannot be empty");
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
            <View style={styles.avatarContainer}>
              <CartoonIcon 
                text={profile.name.charAt(0)} 
                size={70} 
                color={isPremium ? "#FFD700" : "#4FACFE"}
                isPremium={isPremium}
              />
            </View>
            
            <View style={styles.nameContainer}>
              <Text style={styles.label}>{isPremium ? "LEGENDARY MEMBER" : "PLAYER NAME"}</Text>
              
              {isEditing ? (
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
                <View style={styles.displayRow}>
                  <Text style={[styles.nameText, isPremium && styles.premiumNameText]} numberOfLines={1}>
                    {profile.name}
                  </Text>
                  <TouchableOpacity onPress={() => setIsEditing(true)} style={styles.smallIconBtn}>
                     <Ionicons name="pencil-sharp" size={24} color="#999" />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {/* 2. STATS COLUMN */}
          <View style={styles.statsHeader}>
            <Text style={styles.sectionTitle}>CAREER STATS</Text>
            <View style={styles.line} />
          </View>
          
          <View style={styles.columnContainer}>
            <StatRow title="GLOBAL RANK" value={profile.rank || 500} icon={STAT_ICONS.avg} color="#4FACFE" />
            <StatRow title="BEST SCORE" value={profile.bestScore || 0} icon={STAT_ICONS.best} color="#FFD700" />
            <StatRow title="TOTAL WINS" value={profile.wins || 0} icon={STAT_ICONS.wins} color="#4CD964" />
            <StatRow title="GAMES PLAYED" value={profile.gamesPlayed || 0} icon={STAT_ICONS.games} color="#FF6B6B" />
          </View>

          {/* 3. CENTERED SIMPLE BACK BUTTON */}
          <TouchableOpacity 
            onPress={() => router.replace('/')}
            style={styles.simpleBackBtn}
          >
              <Text style={styles.simpleBackText}>BACK TO MENU</Text>
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

// 🧱 ROW COMPONENT
function StatRow({ title, value, icon, color }) {
  return (
    <View style={styles.statRow}>
       <View style={styles.statRowLeft}>
          <View style={[styles.iconBadge, { backgroundColor: color }]}>
             <Image source={icon} style={styles.rowIcon} resizeMode="contain" />
          </View>
          <Text style={styles.rowTitle}>{title}</Text>
       </View>
       <Text style={[styles.rowValue, { color: color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 50 },
  
  pageTitle: { fontFamily: 'TitanOne_400Regular', fontSize: 40, color: 'white', textAlign: 'center', marginBottom: 20, textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: {width: 2, height: 2}, textShadowRadius: 5 },
  
  // Player Card
  playerCard: { backgroundColor: 'rgba(255,255,255,0.95)', padding: 15, borderRadius: 25, marginBottom: 20, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.1, elevation: 5 },
  premiumCard: { borderWidth: 3, borderColor: '#FFD700' }, 
  avatarContainer: { marginRight: 15 },
  nameContainer: { flex: 1, justifyContent: 'center' },
  label: { color: '#888', fontWeight: 'bold', marginBottom: 4, fontSize: 10, letterSpacing: 1 },
  displayRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 40 },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 40 },
  nameText: { flex: 1, fontFamily: 'TitanOne_400Regular', fontSize: 24, color: '#333', marginRight: 10 },
  premiumNameText: { color: '#C77D00' },
  input: { flex: 1, backgroundColor: '#eee', borderRadius: 8, height: 40, paddingHorizontal: 10, fontSize: 18, fontWeight: 'bold', color: '#333' },
  smallIconBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f0f0', borderRadius: 20 },

  // Stats
  statsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontFamily: 'TitanOne_400Regular', color: 'white', fontSize: 20, marginRight: 10 },
  line: { flex: 1, height: 2, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 1 },
  columnContainer: { gap: 12 },

  // Row Styles
  statRow: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.1, elevation: 3,
    height: 72, 
  },
  statRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  iconBadge: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  rowIcon: { width: 95, height: 95 },
  rowTitle: { fontFamily: 'TitanOne_400Regular', fontSize: 14, color: '#888', letterSpacing: 0.5 },
  rowValue: { fontFamily: 'TitanOne_400Regular', fontSize: 28 },

  // Simple Back Button (Centered)
  simpleBackBtn: {
    marginTop: 30,
    alignSelf: 'center',
    padding: 10,
  },
  simpleBackText: {
    fontFamily: 'TitanOne_400Regular',
    color: 'rgba(95, 93, 93, 0.8)', 
    fontSize: 14,
    letterSpacing: 1,
    textDecorationLine: 'underline',
  },
});