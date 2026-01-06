import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, BackHandler } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenWrapper from '../../components/ScreenWrapper';
import CartoonButton from '../../components/CartoonButton';
import RoomService from '../../services/RoomService';
import SoundService from '../../services/SoundService';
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
        
        // 2. Calculate Bill Logic
        if (data.gameMode === 'bill_split' && data.totalBill) {
            const bill = parseFloat(data.totalBill);
            const method = data.splitMethod || 'standard';
            const processed = calculateBillSplit(playersArray, bill, method);
            setCalculatedPlayers(processed);
        } else {
            // Standard Sort for other modes
            setCalculatedPlayers(playersArray.sort((a, b) => b.score - a.score));
        }

        setRoomData(data);
        SoundService.play('win'); 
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
        <Text style={styles.loadingText}>Calculating Bill...</Text>
      </ScreenWrapper>
    );
  }

  const isBillSplit = roomData.gameMode === 'bill_split';
  const winner = calculatedPlayers[0];

  return (
    <ScreenWrapper style={styles.container} variant={isBillSplit ? 'bill_split' : 'home'}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        <Text style={styles.title}>
          {isBillSplit ? "PAYMENT DUE!" : "GAME OVER"}
        </Text>

        {/* 🧾 BILL SPLIT RECEIPT */}
        {isBillSplit ? (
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
        ) : (
          /* ⚔️ STANDARD WINNER CARD */
          <View style={styles.winnerCard}>
             <View style={styles.crownCircle}>
                <Text style={{fontSize: 40}}>👑</Text>
             </View>
             <Text style={styles.winnerText}>🏆 WINNER 🏆</Text>
             <Text style={styles.winnerName}>{winner?.name}</Text>
             <Text style={styles.winnerScore}>{winner?.score} TAPS</Text>
             
             {roomData.customStake && (
                <View style={styles.punishmentBox}>
                    <Text style={styles.punishmentLabel}>STAKE:</Text>
                    <Text style={styles.punishmentText}>{roomData.customStake}</Text>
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

  // 🏆 STANDARD STYLES
  winnerCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)', padding: 30, borderRadius: 30, alignItems: 'center',
    width: '100%', maxWidth: 350, marginBottom: 30, borderWidth: 4, borderColor: '#FFD700',
    shadowColor: '#FFD700', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 20, elevation: 10,
  },
  crownCircle: { 
    marginTop: -55, backgroundColor: 'white', padding: 10, borderRadius: 50, elevation: 5, marginBottom: 10 
  },
  winnerText: { fontSize: 24, fontWeight: 'bold', color: '#FFD700', marginBottom: 5, letterSpacing: 2 },
  winnerName: { fontFamily: 'TitanOne_400Regular', fontSize: 40, color: '#333', textAlign: 'center' },
  winnerScore: { fontSize: 20, fontWeight: 'bold', color: '#888', marginTop: 5 },

  punishmentBox: {
    marginTop: 20, backgroundColor: '#FF6B6B', padding: 15, borderRadius: 15, width: '100%', alignItems: 'center'
  },
  punishmentLabel: { color: '#721c24', fontWeight: 'bold', fontSize: 12 },
  punishmentText: { color: 'white', fontWeight: '900', fontSize: 18, textAlign: 'center' },

  footer: { width: '100%', alignItems: 'center' }
});