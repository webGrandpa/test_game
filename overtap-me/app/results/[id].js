import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, BackHandler } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenWrapper from '../../components/ScreenWrapper';
import CartoonButton from '../../components/CartoonButton';
import RoomService from '../../services/RoomService';
import SoundService from '../../services/SoundService';
import RankService from '../../services/RankService';
import { UserService } from '../../services/UserService';
import { useInterstitialAd } from '../../hooks/useInterstitialAd';

// 🧩 COMPONENTS
import BillReceipt from '../../components/results/BillReceipt';
import RankedResultsTable from '../../components/results/RankedResultsTable';

// 🛠️ UTILS
import { calculateBillSplit } from '../../utils/ResultUtils';

export default function ResultsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [roomData, setRoomData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [calculatedPlayers, setCalculatedPlayers] = useState([]);

  // 💰 Setup Interstitial Ad
  const { showInterstitialAd } = useInterstitialAd();
  const [currentUserId, setCurrentUserId] = useState(null);

  useEffect(() => {
    const initUser = async () => {
        const uid = await UserService.getUserId();
        setCurrentUserId(uid);
    };
    initUser();

    // 🎧 LISTEN FOR UPDATES (Real-time Tie Resolution & Rematch)
    const unsubscribe = RoomService.listenToRoom(id, (data) => {
      if (data) {
        // 🚨 REMATCH TRIGGERED? -> Go to Lobby
        if (data.status === 'waiting') {
            router.replace(`/lobby/${id}`);
            return;
        }

        // 1. Process Players
        const playersArray = data.players ? Object.values(data.players) : [];
        let sortedPlayers = [];

        // 2. Calculate Bill Logic
        if (data.gameMode === 'bill_split' && data.totalBill) {
            const bill = parseFloat(data.totalBill);
            const method = data.splitMethod || 'standard';
            sortedPlayers = calculateBillSplit(playersArray, bill, method);
        } else {
            // Standard Sort
            sortedPlayers = playersArray.sort((a, b) => b.score - a.score);
            
            // 🧠 CALCULATE RANK CHANGES (Online)
            if (data.gameMode && data.gameMode.startsWith('online')) {
                const isTie = sortedPlayers.length >= 2 && sortedPlayers[0].score === sortedPlayers[1].score;
                data.isTie = isTie;

                sortedPlayers = sortedPlayers.map((p, index) => {
                    const isWinner = index === 0;
                    const isPartOfTie = isTie && p.score === sortedPlayers[0].score;
                    
                    let change = 0;
                    if (data.gameMode === 'online_duel') {
                         if (isPartOfTie) change = 10;
                         else change = isWinner ? 25 : -15;
                    }
                    if (data.gameMode === 'online_royale') {
                         if (isPartOfTie) change = 40;
                         else change = isWinner ? 100 : -10;
                    }
                    return { ...p, rankChange: change };
                });
            }
        }

        // 🏳️ CHECK TIE RESOLUTION (Did someone Give Up?)
        if (data.tieResolution && data.tieResolution.winnerId) {
             // Force Resort based on resolution
             sortedPlayers.sort((a,b) => {
                 if (a.id === data.tieResolution.winnerId) return -1;
                 if (b.id === data.tieResolution.winnerId) return 1;
                 return b.score - a.score;
             });
             data.isTie = false; // Resolved!
        }

        setCalculatedPlayers(sortedPlayers);
        setRoomData(data);
        
        // Play win sound only once (naive check)
        if (loading) SoundService.play('win'); 

        // 3. 🏆 UPDATE RANK (Online Only) - Only update once
        if (loading && data.gameMode && data.gameMode.startsWith('online')) {
           handleRankUpdate(data.gameMode, sortedPlayers);
        }
      }
      setLoading(false);
    });

    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      handleExit();
      return true;
    });

    return () => {
        unsubscribe();
        backHandler.remove();
    };
  }, [id]);

  const handleRankUpdate = async (gameMode, sortedPlayers) => {
     try {
        const myName = await AsyncStorage.getItem('userName');
        // Use PRE-CALCULATED rankChange
        const myPlayer = sortedPlayers.find(p => p.name === myName);
        const points = myPlayer ? (myPlayer.rankChange || 0) : 0;
        if (points !== 0) {
            await RankService.updateRank(await UserService.getUserId(), points);
        }
     } catch(e) { console.warn("Rank update error:", e); }
  };

  const handleExit = () => {
    showInterstitialAd();
    router.replace('/');
  };

  const handleRematch = async () => {
      await RoomService.resetRoom(id);
      // Listener will handle navigation to Lobby
  };

  const handleGiveUp = async () => {
      // Find the OTHER player (Winner)
      const myId = await UserService.getUserId();
      const opponent = calculatedPlayers.find(p => p.id !== myId);
      if (opponent) {
          await RoomService.resolveTie(id, opponent.id);
      }
  };

  if (loading || !roomData) {
    return (
      <ScreenWrapper style={styles.center} variant="home">
        <ActivityIndicator size="large" color="white" />
        <Text style={styles.loadingText}>Calculating Results...</Text>
      </ScreenWrapper>
    );
  }

  const isBillSplit = roomData.gameMode === 'bill_split';
  // DRAW LOGIC CHECK
  const isTie = !roomData.tieResolution && (roomData.isTie || (calculatedPlayers.length >= 2 && calculatedPlayers[0].score === calculatedPlayers[1].score && !isBillSplit));
  const isOnline = roomData.gameMode.startsWith('online');

  return (
    <ScreenWrapper style={styles.container} variant={isBillSplit ? 'bill_split' : 'home'}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        <Text style={styles.title}>
          {isBillSplit ? "PAYMENT DUE!" : (isTie ? "IT'S A DRAW!" : "GAME OVER")}
        </Text>

        {/* 1. 🧾 BILL SPLIT RECEIPT */}
        {isBillSplit && (
          <BillReceipt calculatedPlayers={calculatedPlayers} totalBill={roomData.totalBill} />
        )}
        
        {/* 2. 🏆 RESULTS TABLE */}
        {!isBillSplit && (
            <RankedResultsTable 
                calculatedPlayers={calculatedPlayers} 
                gameMode={roomData.gameMode} 
                isTie={isTie} 
            />
        )}
        
        {/* 3. ⚔️ PRIVATE TIE BREAKER UI */}
        {isTie && !isOnline && (
            <View style={styles.tieBreakerContainer}>
                <Text style={styles.tieTitle}>STALEMATE DETECTED!</Text>
                <Text style={styles.tieSub}>You cannot leave until a winner is decided!</Text>
                
                <View style={styles.tieButtons}>
                    <CartoonButton 
                        title="REMATCH" 
                        onPress={handleRematch} 
                        variant="success"
                        style={{flex:1, marginRight:10}}
                    />
                    <CartoonButton 
                        title="GIVE UP" 
                        onPress={handleGiveUp} 
                        variant="danger"
                        style={{flex:1, marginLeft:10}}
                    />
                </View>
            </View>
        )}

        {/* Hide Back Button if handling private tie */}
        {(!isTie || isOnline) && (
            <View style={styles.footer}>
            <CartoonButton 
                title="BACK TO MENU" 
                onPress={handleExit} 
            />
            </View>
        )}

      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20, alignItems: 'center', paddingBottom: 50 },
  center: { justifyContent: 'center', alignItems: 'center' },
  
  title: { 
    fontFamily: 'TitanOne_400Regular', fontSize: 42, color: 'white', marginBottom: 20, textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: {width: 2, height: 2}, textShadowRadius: 5
  },
  loadingText: { color: 'white', marginTop: 10, fontSize: 18, fontFamily: 'TitanOne_400Regular' },
  
  footer: { width: '100%', alignItems: 'center' },

  // TIE BREAKER
  tieBreakerContainer: { 
      width: '100%', backgroundColor: 'rgba(0,0,0,0.5)', padding: 20, borderRadius: 20, 
      alignItems: 'center', marginTop: 10, borderWidth: 2, borderColor: '#FFD700',
  },
  tieTitle: { fontFamily: 'TitanOne_400Regular', color: '#FFD700', fontSize: 24, marginBottom: 5 },
  tieSub: { color: 'white', fontSize: 14, marginBottom: 20, textAlign: 'center' },
  tieButtons: { flexDirection: 'row', width: '100%', justifyContent: 'space-between' }
});