import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import ScreenWrapper from '../../components/ScreenWrapper';
import CartoonButton from '../../components/CartoonButton';
import RoomService from '../../services/RoomService';
import { calculateBillSplit } from '../../utils/gameMath'; // 👈 Import the math

export default function ResultScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [results, setResults] = useState(null);
  const [roomInfo, setRoomInfo] = useState(null);

  useEffect(() => {
    const unsubscribe = RoomService.listenToRoom(id, (data) => {
      if (data && data.players) {
        setRoomInfo(data); // Save the whole room object (to get totalBill)

        // 1. Sort Players (Winner first)
        let sortedPlayers = data.players.sort((a, b) => b.score - a.score);

        // 2. Apply Bill Split Logic if needed
        if (data.gameMode === 'bill_split' && data.totalBill) {
          sortedPlayers = calculateBillSplit(sortedPlayers, data.totalBill);
        }

        setResults(sortedPlayers);
      }
    });

    return () => unsubscribe();
  }, [id]);

  const handleHome = () => {
    router.replace('/');
  };

  if (!results) return (
    <ScreenWrapper style={styles.center}>
      <ActivityIndicator size="large" color="white" />
      <Text style={{color:'white'}}>Calculating Results...</Text>
    </ScreenWrapper>
  );

  const isBillSplit = roomInfo?.gameMode === 'bill_split';

  return (
    <ScreenWrapper style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {isBillSplit ? "BILL SPLIT" : "GAME OVER"}
        </Text>
      </View>

      {/* 🏆 THE WINNER CARD */}
      <View style={styles.winnerBox}>
        <Text style={styles.winnerLabel}>🏆 THE CHAMPION 🏆</Text>
        <Text style={styles.winnerName}>{results[0]?.name}</Text>
        <Text style={styles.winnerScore}>{results[0]?.score} TAPS</Text>
        
        {isBillSplit && (
          <View style={styles.winnerPayBadge}>
             <Text style={styles.winnerPayText}>
               PAYS ONLY: ${results[0]?.amountToPay}
             </Text>
          </View>
        )}
      </View>

      <Text style={styles.listHeader}>FULL BREAKDOWN</Text>

      <FlatList
        data={results}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => (
          <View style={[styles.card, index === 0 && styles.winnerCard]}>
            <View style={styles.leftSide}>
              <View style={styles.rankBadge}>
                <Text style={styles.rankText}>#{index + 1}</Text>
              </View>
              <View>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.subText}>{item.score} Taps</Text>
              </View>
            </View>

            {/* SHOW MONEY IF BILL SPLIT */}
            {isBillSplit ? (
               <View style={styles.moneyBadge}>
                 <Text style={styles.moneyLabel}>PAYS</Text>
                 <Text style={styles.moneyText}>${item.amountToPay}</Text>
               </View>
            ) : (
               <Text style={styles.score}>{item.score}</Text>
            )}
          </View>
        )}
      />

      <View style={styles.footer}>
        <CartoonButton title="BACK TO MENU" onPress={handleHome} />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { alignItems: 'center', marginTop: 40, marginBottom: 20 },
  title: { fontSize: 36, fontWeight: '900', color: 'white', fontStyle: 'italic' },
  
  winnerBox: { 
    alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', 
    padding: 20, borderRadius: 20, marginBottom: 20, borderWidth: 2, borderColor: '#FFD700'
  },
  winnerLabel: { color: '#FFD700', fontWeight: 'bold', fontSize: 18, marginBottom: 5 },
  winnerName: { color: 'white', fontWeight: '900', fontSize: 32 },
  winnerScore: { color: 'white', fontSize: 16 },
  winnerPayBadge: { backgroundColor: '#4CD964', paddingHorizontal: 15, paddingVertical: 5, borderRadius: 10, marginTop: 10 },
  winnerPayText: { color: 'white', fontWeight: 'bold', fontSize: 18 },

  listHeader: { color: 'white', fontWeight: 'bold', marginBottom: 10 },
  list: { gap: 10 },
  card: { 
    backgroundColor: 'white', padding: 15, borderRadius: 12, 
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' 
  },
  winnerCard: { borderWidth: 3, borderColor: '#FFD700' },
  leftSide: { flexDirection: 'row', alignItems: 'center' },
  rankBadge: { 
    backgroundColor: '#eee', width: 30, height: 30, borderRadius: 15, 
    alignItems: 'center', justifyContent: 'center', marginRight: 10 
  },
  rankText: { fontWeight: 'bold', color: '#555' },
  name: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  subText: { fontSize: 12, color: '#888' },
  score: { fontSize: 24, fontWeight: '900', color: '#4FACFE' },

  moneyBadge: { alignItems: 'flex-end' },
  moneyLabel: { fontSize: 10, color: '#FF6B6B', fontWeight: 'bold' },
  moneyText: { fontSize: 20, fontWeight: '900', color: '#FF6B6B' },
  
  footer: { marginTop: 20, marginBottom: 40 },
});