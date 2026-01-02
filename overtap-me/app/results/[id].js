import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenWrapper from '../../components/ScreenWrapper';
import CartoonButton from '../../components/CartoonButton';
import RoomService from '../../services/RoomService';
import { calculateBillSplit } from '../../utils/gameMath';
import { UserService } from '../../services/UserService'; 
import SoundService from '../../services/SoundService';
import { useInterstitialAd } from '../../hooks/useInterstitialAd'; 

export default function ResultScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [results, setResults] = useState(null);
  const [roomInfo, setRoomInfo] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const hasUpdatedStats = useRef(false);

  // 💰 Setup Interstitial Ad
  const { showInterstitialAd } = useInterstitialAd();

  useEffect(() => {
    AsyncStorage.getItem('userName').then(name => setCurrentUser(name));

    const unsubscribe = RoomService.listenToRoom(id, async (data) => {
      if (data) {
        setRoomInfo(data); 

        if (data.status === 'waiting') {
            router.replace(`/lobby/${id}`);
            return;
        }

        if (data.players) {
            let sortedPlayers = Object.values(data.players).sort((a, b) => b.score - a.score);
            if (data.gameMode === 'bill_split' && data.totalBill) {
                sortedPlayers = calculateBillSplit(sortedPlayers, data.totalBill);
            }
            setResults(sortedPlayers);

            if (!hasUpdatedStats.current) {
                const myId = await AsyncStorage.getItem('currentUserId');
                const myPlayer = sortedPlayers.find(p => p.id === myId);
                if (myPlayer) {
                    hasUpdatedStats.current = true; 
                    const amIWinner = sortedPlayers[0].id === myId;
                    if (amIWinner) { SoundService.play('win'); SoundService.vibrate('success'); }
                    else { SoundService.play('lose'); SoundService.vibrate('error'); }
                    await UserService.updateStats(myPlayer.score, amIWinner);
                }
            }
        }
      }
    });
    return () => unsubscribe();
  }, [id]);

  const handleRequestRematch = async () => RoomService.requestRematch(id, currentUser);
  const handleAcceptRematch = async () => RoomService.resetRoom(id);
  const handleDeclineRematch = async () => RoomService.declineRematch(id);
  
  // 💰 Show Ad on Exit
  const handleHome = () => {
    showInterstitialAd(); 
    router.replace('/');
  };

  if (!results) return (
    <ScreenWrapper variant="results" style={styles.center}>
      <ActivityIndicator size="large" color="white" />
      <Text style={{color:'white', marginTop: 10, fontWeight: 'bold'}}>Calculating...</Text>
    </ScreenWrapper>
  );

  const isBillSplit = roomInfo?.gameMode === 'bill_split';
  const customStake = roomInfo?.customStake;
  const rematchStatus = roomInfo?.rematchStatus || 'none'; 
  const requesterName = roomInfo?.rematchRequester;
  const isMyRequest = requesterName === currentUser;

  return (
    <ScreenWrapper variant="results" style={styles.container}>
      
      <Text style={styles.headerTitle}>
        {isBillSplit ? "BILL SPLIT" : "GAME OVER"}
      </Text>

      {/* 🏆 WINNER CARD */}
      <View style={styles.winnerContainer}>
        <View style={styles.crownCircle}><Text style={{fontSize: 40}}>👑</Text></View>
        <Text style={styles.winnerLabel}>WINNER</Text>
        <Text style={styles.winnerName}>{results[0]?.name}</Text>
        <Text style={styles.winnerScore}>{results[0]?.score} TAPS</Text>
        
        {isBillSplit && (
          <View style={styles.payBadge}>
             <Text style={styles.payText}>PAYS: ${results[0]?.amountToPay}</Text>
          </View>
        )}
      </View>

      {/* 💀 PUNISHMENT CARD */}
      {customStake && (
        <View style={styles.punishmentCard}>
          <Text style={styles.punishmentLabel}>LOSER MUST:</Text>
          <Text style={styles.punishmentText}>{customStake}</Text>
        </View>
      )}

      {/* LIST */}
      <View style={styles.listContainer}>
        <FlatList
          data={results.slice(1)} // Skip winner, show rest
          keyExtractor={item => item.id}
          showsVerticalScrollIndicator={false}
          renderItem={({ item, index }) => (
            <View style={styles.rowItem}>
              <View style={styles.rankCircle}><Text style={styles.rankText}>#{index + 2}</Text></View>
              <Text style={styles.rowName}>{item.name}</Text>
              <Text style={styles.rowScore}>
                {isBillSplit ? `$${item.amountToPay}` : item.score}
              </Text>
            </View>
          )}
        />
      </View>

      {/* NEGOTIATION */}
      <View style={styles.footer}>
        {rematchStatus === 'declined' && (
            <View style={styles.statusBoxRed}><Text style={styles.statusText}>Rematch Declined</Text></View>
        )}
        {rematchStatus === 'requested' && !isMyRequest && (
            <View style={styles.glassBox}>
                <Text style={styles.statusText}>{requesterName} wants a rematch!</Text>
                <View style={styles.btnRow}>
                    <View style={{flex:1}}><CartoonButton title="YES" onPress={handleAcceptRematch} variant="success"/></View>
                    <View style={{width: 10}}/>
                    <View style={{flex:1}}><CartoonButton title="NO" onPress={handleDeclineRematch} variant="danger"/></View>
                </View>
            </View>
        )}
        {rematchStatus === 'requested' && isMyRequest && (
            <View style={styles.glassBox}>
                <ActivityIndicator color="white" />
                <Text style={styles.statusText}>Waiting for response...</Text>
            </View>
        )}
        {rematchStatus === 'none' && (
             <CartoonButton title="PLAY AGAIN 🔄" onPress={handleRequestRematch} variant="secondary" />
        )}

        {(rematchStatus !== 'requested' || isMyRequest) && (
             <View style={{marginTop: 10}}>
                <CartoonButton title="EXIT" onPress={handleHome} variant="primary" />
             </View>
        )}
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  headerTitle: { 
    fontSize: 40, fontWeight: '900', color: 'white', textAlign: 'center', marginVertical: 20,
    textShadowColor: 'black', textShadowOffset: {width:3, height:3}, textShadowRadius: 0, fontStyle: 'italic'
  },

  // Winner Card
  winnerContainer: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 30, padding: 20, alignItems: 'center', marginBottom: 15,
    shadowColor: '#FFD700', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 20, elevation: 10,
    borderWidth: 4, borderColor: '#FFD700'
  },
  crownCircle: { marginTop: -45, backgroundColor: 'white', padding: 10, borderRadius: 50, elevation: 5 },
  winnerLabel: { color: '#FFD700', fontWeight: 'bold', fontSize: 14, letterSpacing: 2, marginTop: 5 },
  winnerName: { color: '#333', fontWeight: '900', fontSize: 36, marginBottom: 5 },
  winnerScore: { color: '#555', fontSize: 18, fontWeight: 'bold' },
  payBadge: { backgroundColor: '#4CD964', paddingHorizontal: 15, paddingVertical: 5, borderRadius: 10, marginTop: 5 },
  payText: { color: 'white', fontWeight: 'bold', fontSize: 16 },

  // Punishment
  punishmentCard: {
    backgroundColor: '#FF6B6B', padding: 15, borderRadius: 20, alignItems: 'center', marginBottom: 15,
    borderWidth: 3, borderColor: 'white', transform: [{rotate: '-2deg'}]
  },
  punishmentLabel: { color: '#721c24', fontWeight: '900', fontSize: 14 },
  punishmentText: { color: 'white', fontWeight: '900', fontSize: 22, textAlign: 'center' },

  // List
  listContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 20, padding: 10, marginBottom: 10 },
  rowItem: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', 
    padding: 12, borderRadius: 15, marginBottom: 8 
  },
  rankCircle: { width: 30, height: 30, backgroundColor: '#eee', borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  rankText: { fontWeight: 'bold', color: '#555' },
  rowName: { flex: 1, fontWeight: 'bold', fontSize: 16, color: '#333' },
  rowScore: { fontWeight: '900', fontSize: 18, color: '#4FACFE' },

  // Footer / Status
  footer: { marginBottom: 20 },
  glassBox: { backgroundColor: 'rgba(0,0,0,0.6)', padding: 15, borderRadius: 20, alignItems: 'center' },
  statusBoxRed: { backgroundColor: '#FF6B6B', padding: 10, borderRadius: 15, alignItems: 'center', marginBottom: 10 },
  statusText: { color: 'white', fontWeight: 'bold', fontSize: 16, marginBottom: 10, textAlign: 'center' },
  btnRow: { flexDirection: 'row', width: '100%' },
});