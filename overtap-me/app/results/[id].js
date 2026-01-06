import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, BackHandler } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenWrapper from '../../components/ScreenWrapper';
import CartoonButton from '../../components/CartoonButton';
import RoomService from '../../services/RoomService';
import SoundService from '../../services/SoundService';
import RankService from '../../services/RankService'; // 👈 Import RankService
import { UserService } from '../../services/UserService'; // 👈 Import UserService
import { useInterstitialAd } from '../../hooks/useInterstitialAd';

export default function ResultsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [roomData, setRoomData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [calculatedPlayers, setCalculatedPlayers] = useState([]);

  // 💰 Setup Interstitial Ad
  const { showInterstitialAd } = useInterstitialAd();

  useEffect(() => {
    const fetchResults = async () => {
      const data = await RoomService.getRoom(id);
      
      if (data) {
        // 1. Process Players
        const playersArray = data.players ? Object.values(data.players) : [];
        let sortedPlayers = [];

        // 2. Calculate Bill Logic
        if (data.gameMode === 'bill_split' && data.totalBill) {
            const bill = parseFloat(data.totalBill);
            const method = data.splitMethod || 'standard';
            sortedPlayers = calculateBillSplit(playersArray, bill, method);
        } else {
            // Standard Sort for other modes
            sortedPlayers = playersArray.sort((a, b) => b.score - a.score);
            
            // 🧠 CALCULATE RANK CHANGES (For Display Only)
            if (data.gameMode && data.gameMode.startsWith('online')) {
                // ⚖️ CHECK TIE (Top 2 players have same score)
                const isTie = sortedPlayers.length >= 2 && sortedPlayers[0].score === sortedPlayers[1].score;
                data.isTie = isTie;

                sortedPlayers = sortedPlayers.map((p, index) => {
                    const isWinner = index === 0;
                    const isPartOfTie = isTie && p.score === sortedPlayers[0].score;
                    
                    let change = 0;
                    if (data.gameMode === 'online_duel') {
                         if (isPartOfTie) change = 10; // Tie: +10
                         else change = isWinner ? 25 : -15;
                    }
                    if (data.gameMode === 'online_royale') {
                         if (isPartOfTie) change = 40; // Split top prize
                         else change = isWinner ? 100 : -10;
                    }
                    return { ...p, rankChange: change };
                });
            }
        }

        setCalculatedPlayers(sortedPlayers);
        setRoomData(data);
        SoundService.play('win'); 
        
        // 3. 🏆 UPDATE RANK (Online Only)
        if (data.gameMode && data.gameMode.startsWith('online')) {
           handleRankUpdate(data.gameMode, sortedPlayers);
        }
      }
      setLoading(false);
    };

    fetchResults();

    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      handleExit();
      return true;
    });

    return () => backHandler.remove();
  }, [id]);

  const handleRankUpdate = async (gameMode, sortedPlayers) => {
     try {
        const myId = await UserService.getUserId(); // Persistent ID
        const myName = await AsyncStorage.getItem('userName');
        
        const myIndex = sortedPlayers.findIndex(p => p.name === myName);
        
        if (myIndex === -1) return; // Not found

        // Use PRE-CALCULATED rankChange from sortedPlayers map
        const myPlayer = sortedPlayers.find(p => p.name === myName);
        const points = myPlayer ? (myPlayer.rankChange || 0) : 0;

        if (points !== 0) {
            await RankService.updateRank(myId, points);
        }

     } catch(e) {
         console.warn("Rank update error:", e);
     }
  };

  // 🧮 MATH: The more you tap, the less you pay.
  const calculateBillSplit = (players, totalBill, method) => {
    if (players.length === 0) return [];

    let sortedPlayers = [...players].sort((a, b) => b.score - a.score); // Winner first

    // 1️⃣ LOSER PAYS ALL
    if (method === 'loser_all') {
        const loserIndex = sortedPlayers.length - 1;
        return sortedPlayers.map((p, index) => ({
            ...p,
            payAmount: index === loserIndex ? totalBill.toFixed(2) : "0.00"
        }));
    }

    // 2️⃣ WINNER FREE (Winner pays 0, others split)
    if (method === 'winner_free') {
        // Winner (Index 0) pays 0
        const winner = { ...sortedPlayers[0], payAmount: "0.00" };
        
        // Others split the bill normally
        const others = sortedPlayers.slice(1);
        const othersCalculated = calculateStandardSplit(others, totalBill);
        
        return [winner, ...othersCalculated];
    }

    // 3️⃣ BILL SPLIT (Standard - Weighted)
    return calculateStandardSplit(sortedPlayers, totalBill);
  };

  const calculateStandardSplit = (players, totalBill) => {
    // 1. Calculate "Inverse Weights" (1 / score)
    const playersWithWeights = players.map(p => ({
        ...p,
        weight: 1 / (p.score + 5) // +5 makes the curve less extreme
    }));

    // 2. Sum of all weights
    const totalWeight = playersWithWeights.reduce((sum, p) => sum + p.weight, 0);

    // 3. Distribute Bill
    return playersWithWeights.map(p => {
        const share = p.weight / totalWeight;
        const payAmount = (share * totalBill).toFixed(2);
        return { ...p, payAmount };
    }).sort((a, b) => b.score - a.score);
  };

  const handleExit = () => {
    showInterstitialAd();
    router.replace('/');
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
  // We rely on roomData.isTie set in fetchResults, OR check calculatedPlayers
  const winner = calculatedPlayers[0];
  const isTie = roomData.isTie || (calculatedPlayers.length >= 2 && calculatedPlayers[0].score === calculatedPlayers[1].score && !isBillSplit);

  return (
    <ScreenWrapper style={styles.container} variant={isBillSplit ? 'bill_split' : 'home'}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        <Text style={styles.title}>
          {isBillSplit ? "PAYMENT DUE!" : (isTie ? "IT'S A DRAW!" : "GAME OVER")}
        </Text>

        {/* 1. 🧾 BILL SPLIT RECEIPT */}
        {isBillSplit && (
          <View style={styles.receiptCard}>
            <View style={styles.receiptHoles}>
               {[1,2,3,4,5,6].map(i => <View key={i} style={styles.hole} />)}
            </View>

            <Text style={styles.receiptHeader}>DINNER BILL</Text>
            <Text style={styles.receiptDate}>{new Date().toLocaleDateString()}</Text>
            
            <View style={styles.dashedLine} />

            {/* HEADER ROW */}
            <View style={{flexDirection:'row', justifyContent:'space-between', marginBottom:10, paddingBottom:5, borderBottomWidth:1, borderColor:'#eee'}}>
                <Text style={{color:'#999', fontSize:12, fontWeight:'bold'}}>PLAYER</Text>
                <Text style={{color:'#999', fontSize:12, fontWeight:'bold'}}>TAPS</Text>
                <Text style={{color:'#999', fontSize:12, fontWeight:'bold'}}>PAYS</Text>
            </View>

            {/* PLAYER LIST */}
            {calculatedPlayers.map((p, index) => {
              const isWinner = index === 0;
              return (
                <View key={p.id || index} style={styles.receiptRow}>
                  <View style={{flex: 1}}>
                    <Text style={[styles.itemText, isWinner && styles.winnerTextRow]}>
                       {p.name} {isWinner && "👑"}
                    </Text>
                  </View>
                  
                  <View style={{width: 60, alignItems:'center'}}>
                    <Text style={styles.scoreText}>{p.score}</Text>
                  </View>

                  <View style={{width: 80, alignItems:'flex-end'}}>
                    <Text style={[styles.priceText, isWinner && styles.winnerPrice]}>
                        ${p.payAmount}
                    </Text>
                  </View>
                </View>
              );
            })}

            <View style={styles.dashedLine} />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>TOTAL</Text>
              <Text style={styles.totalValue}>${roomData.totalBill}</Text>
            </View>
          </View>
        )}
        
        {/* 2. 🏆 ONLINE RANKED RESULTS */}
        {!isBillSplit && (
            <View style={styles.resultsCard}>
                 <Text style={styles.cardHeader}>MATCH RESULTS</Text>
                 
                 <View style={styles.tableHeader}>
                     <Text style={[styles.th, {flex:2}]}>PLAYER</Text>
                     <Text style={[styles.th, {width:50, textAlign:'center'}]}>SCORE</Text>
                     <Text style={[styles.th, {width:60, textAlign:'right'}]}>RANK</Text>
                 </View>

                 {calculatedPlayers.map((p, index) => {
                     const isWinner = index === 0;
                     // In tie, both are winners visually or handled by loop?
                     // Let's keep logic simple: Top rendered first.
                     const changeText = p.rankChange > 0 ? `+${p.rankChange}` : `${p.rankChange}`;
                     const changeColor = p.rankChange > 0 ? '#4CD964' : (p.rankChange < 0 ? '#FF6B6B' : '#999');

                     return (
                         <View key={p.id} style={[styles.tableRow, isWinner && styles.winnerRow]}>
                             <View style={{flex:2, flexDirection:'row', alignItems:'center'}}>
                                 <Text style={styles.rankPos}>{index + 1}.</Text>
                                 <View>
                                     <Text style={[styles.playerName, isWinner && {color:'#333'}]}>{p.name}</Text>
                                     <Text style={styles.playerRankSub}>🏆 {p.rank || 500}</Text>
                                 </View>
                             </View>
                             
                             <Text style={[styles.scoreVal, isWinner && {color:'#333'}]}>{p.score}</Text>
                             
                             <View style={{width:60, alignItems:'flex-end'}}>
                                 <Text style={[styles.rankChangeVal, {color: changeColor}]}>{changeText}</Text>
                             </View>
                         </View>
                     );
                 })}
                 
                {/* DRAW MESSAGE (Optional internal card if desired, but Title covers it) */}
                {isTie && (
                    <View style={styles.drawBadge}>
                        <Text style={styles.drawBadgeText}>🤝 STALEMATE (+10)</Text>
                    </View>
                )}
            </View>
        )}

        <View style={styles.footer}>
          <CartoonButton 
            title="BACK TO MENU" 
            onPress={handleExit} 
          />
        </View>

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

  // 🧾 RECEIPT STYLES
  receiptCard: {
    backgroundColor: '#fff', width: '100%', maxWidth: 350, padding: 20, paddingTop: 40, 
    borderRadius: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.3, elevation: 10, marginBottom: 30
  },
  receiptHoles: {
    position: 'absolute', top: 10, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-evenly'
  },
  hole: { width: 15, height: 15, borderRadius: 8, backgroundColor: '#333' },
  receiptHeader: {
    fontFamily: 'TitanOne_400Regular', fontSize: 28, color: '#333', textAlign: 'center', marginBottom: 5
  },
  receiptDate: { textAlign: 'center', color: '#888', marginBottom: 15, fontSize: 12 },
  dashedLine: {
    height: 1, borderWidth: 1, borderColor: '#ccc', borderStyle: 'dashed', borderRadius: 1, marginVertical: 15
  },
  
  // Row Styles
  receiptRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  itemText: { fontSize: 16, color: '#333', fontWeight: 'bold' },
  scoreText: { fontSize: 14, color: '#888', fontWeight: 'bold' },
  priceText: { fontSize: 18, color: '#FF6B6B', fontWeight: '900' }, // Red for paying

  winnerTextRow: { color: '#4CD964' }, // Green for winner
  winnerPrice: { color: '#4CD964' }, // Green price (low)

  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 20, fontWeight: '900', color: '#333' },
  totalValue: { fontSize: 32, fontWeight: '900', color: '#333' }, 

  // 🏆 ONLINE RESULTS TABLE
  resultsCard: {
      backgroundColor: 'white', width: '100%', maxWidth: 350, borderRadius: 20, padding: 20, marginBottom: 30,
      shadowColor: '#000', shadowOpacity: 0.2, elevation: 5
  },
  cardHeader: { fontFamily: 'TitanOne_400Regular', fontSize: 24, textAlign: 'center', marginBottom: 20, color: '#333' },
  tableHeader: { flexDirection: 'row', borderBottomWidth: 1, borderColor: '#eee', paddingBottom: 10, marginBottom: 10 },
  th: { fontSize: 12, fontWeight: 'bold', color: '#999' },
  
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: '#f0f0f0' },
  winnerRow: { backgroundColor: '#F0FFF4', marginHorizontal: -20, paddingHorizontal: 20, borderLeftWidth:4, borderLeftColor:'#4CD964' },

  rankPos: { fontSize: 16, fontWeight: '900', color: '#ccc', width: 30 },
  playerName: { fontSize: 16, fontWeight: 'bold', color: '#555' },
  playerRankSub: { fontSize: 10, color: '#999', fontWeight: 'bold', marginTop: 2 },
  scoreVal: { width: 50, textAlign: 'center', fontSize: 18, fontWeight: '900', color: '#555' },
  rankChangeVal: { fontSize: 16, fontWeight: '900' },

  rankChangeVal: { fontSize: 16, fontWeight: '900' },

  drawBadge: { marginTop: 20, backgroundColor: '#E2E8F0', padding: 10, borderRadius: 10, alignItems:'center', width:'100%' },
  drawBadgeText: { color: '#4A5568', fontWeight: '900', fontSize: 16 },

  footer: { width: '100%', alignItems: 'center' }
});