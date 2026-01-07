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
import RevengeSection from '../../components/results/RevengeSection';
import TieBreakerSection from '../../components/results/TieBreakerSection';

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
  const [currentUserName, setCurrentUserName] = useState(null);

  useEffect(() => {
    const initUser = async () => {
        const uid = await UserService.getUserId();
        const name = await AsyncStorage.getItem('userName');
        setCurrentUserId(uid);
        setCurrentUserName(name);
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

        // 🛑 REMATCH DECLINED?
        if (data.rematchStatus === 'declined') {
             // Optional: Handle decline UI here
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
      // ⚠️ EXISTING (Private Tie Only)
      await RoomService.resetRoom(id);
  };

  // ⚔️ REVENGE SYSTEM HANDLERS
  const handleRequestRematch = async () => {
      const myId = await UserService.getUserId(); // SEND ID NOT NAME
      await RoomService.requestRematch(id, myId);
  };

  const handleAcceptRematch = async () => {
      await RoomService.resetRoom(id);
  };

  const handleDeclineRematch = async () => {
      await RoomService.declineRematch(id);
  };

  const handleGiveUp = async () => {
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
  
  // DETERMINE IF WINNER (Index 0) - USE NAME MATCH
  const isWinner = calculatedPlayers.length > 0 && calculatedPlayers[0].name === currentUserName;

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

        {/* 2.5 🎲 STAKE / PUNISHMENT (Duel Only) */}
        {!isTie && !isBillSplit && roomData.customStake && roomData.gameMode === 'duel' && (
            <View style={styles.stakeCard}>
                <Text style={styles.stakeTitle}>PUNISHMENT</Text>
                <Text style={styles.stakeText}>
                    <Text style={{fontWeight: '900', color: '#FF6B6B'}}>
                        {calculatedPlayers[calculatedPlayers.length - 1]?.name}
                    </Text> 
                    {' '}HAS TO:
                </Text>
                <Text style={styles.stakeValue}>"{roomData.customStake}"</Text>
            </View>
        )}
        
        {/* 3. ⚔️ PRIVATE TIE BREAKER UI */}
        {isTie && !isOnline && (
            <TieBreakerSection onRematch={handleRematch} onGiveUp={handleGiveUp} />
        )}

        {/* 4. ⚔️ REVENGE SYSTEM UI (1v1 Modes Only) */}
        {!isTie && !isBillSplit && (roomData.gameMode.includes('duel')) && (
            <RevengeSection 
                rematchStatus={roomData.rematchStatus}
                rematchRequesterId={roomData.rematchRequester} // NOW COMPARING ID WITH ID
                currentUserId={currentUserId}
                isWinner={isWinner}
                onRequest={handleRequestRematch}
                onAccept={handleAcceptRematch}
                onDecline={handleDeclineRematch}
            />
        )}

        {/* Hide Back Button if handling private tie OR waiting for revenge */}
        {(!isTie || isOnline) && roomData.rematchStatus !== 'requested' && (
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

  // Punishments
  stakeCard: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 20,
    borderRadius: 20,
    width: '100%',
    maxWidth: 350,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 3,
    borderColor: '#FF6B6B',
    transform: [{ rotate: '-2deg' }]
  },
  stakeTitle: {
    fontFamily: 'TitanOne_400Regular',
    fontSize: 18,
    color: '#FF6B6B',
    marginBottom: 10
  },
  stakeText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
    marginBottom: 5,
    textAlign: 'center'
  },
  stakeValue: {
    fontFamily: 'TitanOne_400Regular',
    fontSize: 24,
    color: '#333',
    textAlign: 'center',
    marginTop: 5
  },
});