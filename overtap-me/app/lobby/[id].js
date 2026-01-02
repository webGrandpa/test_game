import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenWrapper from '../../components/ScreenWrapper';
import CartoonButton from '../../components/CartoonButton';
import RoomService from '../../services/RoomService';

export default function LobbyScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [roomData, setRoomData] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  
  // 🔒 SECURITY FLAGS
  const hasJoinedGame = useRef(false); 
  const isSuccessfullyJoined = useRef(false);

  useEffect(() => {
    let unsubscribe = null;

    const initLobby = async () => {
      // 👇 FIX: Wait until we actually have the Room Code!
      if (!id) return;

      try {
        console.log("Attempting to join room:", id); // Debug Log
        const name = await AsyncStorage.getItem('userName') || 'Unknown';
        setCurrentUser(name);
        
        // 1. Join Room
        const newPlayerId = await RoomService.joinRoom(id, name);
        
        // ✅ SUCCESS
        isSuccessfullyJoined.current = true;
        await AsyncStorage.setItem('currentUserId', newPlayerId);

      } catch (error) {
        console.error("Join Error:", error); // Debug Log
        Alert.alert("Access Denied", error.message || "Could not join room.");
        router.replace('/'); 
      }
    };

    const setupListener = () => {
       if (!id) return; // Don't listen to nothing

       unsubscribe = RoomService.listenToRoom(id, (data) => {
        if (hasJoinedGame.current) return; 

        if (data) {
          setRoomData(data);

          // Only navigate if we are officially part of the team
          if (data.status === 'playing' && isSuccessfullyJoined.current) {
            hasJoinedGame.current = true;
            router.replace(`/game/${id}`);
          }
        }
      });
    };

    initLobby();
    setupListener();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [id]); // This ensures it re-runs once 'id' is ready

  const handleStartGame = async () => {
    if (!roomData) return;
    await RoomService.updateRoomStatus(id, 'playing');
  };

  if (!roomData) return (
    <ScreenWrapper style={styles.center}>
      <ActivityIndicator size="large" color="#fff" />
      <Text style={styles.loadingText}>Connecting to Room {id}...</Text>
    </ScreenWrapper>
  );

  const isHost = roomData.players && roomData.players.length > 0 && roomData.players[0].name === currentUser;
  const isBillMode = roomData.gameMode === 'bill_split';

  return (
    <ScreenWrapper style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.roomCodeLabel}>ROOM CODE</Text>
        <Text style={styles.roomCode}>{id}</Text>
        
        {isBillMode && roomData.totalBill && (
          <View style={styles.billBadge}>
            <Text style={styles.billText}>💰 BILL: ${roomData.totalBill}</Text>
          </View>
        )}
      </View>

      <Text style={styles.label}>PLAYERS ({roomData.players.length})</Text>
      
      <FlatList
        data={roomData.players}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => (
          <View style={styles.playerCard}>
            <View style={styles.playerInfo}>
              {index === 0 && <Text style={styles.crown}>👑</Text>}
              <Text style={styles.playerName}>{item.name}</Text>
            </View>
            {item.name === currentUser && <Text style={styles.youTag}>(YOU)</Text>}
          </View>
        )}
      />

      <View style={styles.footer}>
        {isHost ? (
          <CartoonButton title="START GAME" onPress={handleStartGame} />
        ) : (
          <View style={styles.waitingBadge}>
            <ActivityIndicator color="white" style={{ marginRight: 10 }} />
            <Text style={styles.waitingText}>Waiting for Host to start...</Text>
          </View>
        )}
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { alignItems: 'center', marginTop: 40, marginBottom: 30 },
  roomCodeLabel: { color: 'white', fontSize: 16, opacity: 0.8 },
  roomCode: { color: 'white', fontSize: 60, fontWeight: '900', letterSpacing: 5 },
  
  billBadge: { backgroundColor: '#FFD700', paddingHorizontal: 15, paddingVertical: 5, borderRadius: 15, marginTop: 10 },
  billText: { fontWeight: '900', color: '#333', fontSize: 16 },

  label: { color: 'white', fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  list: { gap: 10, paddingBottom: 20 },
  
  playerCard: { backgroundColor: 'white', padding: 15, borderRadius: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  playerInfo: { flexDirection: 'row', alignItems: 'center' },
  crown: { fontSize: 18, marginRight: 5 },
  playerName: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  youTag: { color: '#4FACFE', fontWeight: 'bold' },
  
  footer: { marginTop: 20, marginBottom: 40 },
  waitingBadge: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', padding: 15, borderRadius: 15 },
  waitingText: { color: 'white', fontSize: 16, fontWeight: '600', fontStyle: 'italic' },
  loadingText: { color: 'white', marginTop: 10, fontSize: 18 }
});