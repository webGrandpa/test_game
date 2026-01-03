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
  
  const hasJoinedGame = useRef(false); 
  const isSuccessfullyJoined = useRef(false);

  useEffect(() => {
    let unsubscribe = null;

    const initLobbyAndListen = async () => {
      if (!id) return;

      try {
        const name = await AsyncStorage.getItem('userName') || 'Unknown';
        setCurrentUser(name);
        
        // 1. Join Room
        const newPlayerId = await RoomService.joinRoom(id, name);
        isSuccessfullyJoined.current = true;
        await AsyncStorage.setItem('currentUserId', newPlayerId);

        // 2. Listen
        unsubscribe = RoomService.listenToRoom(id, (data) => {
          if (hasJoinedGame.current) return; 

          if (data) {
            setRoomData(data);

            // 👇 AUTO-START LOGIC
            const playerCount = data.players ? data.players.length : 0;
            const amIHost = data.players && data.players[0].name === name;

            if (data.status === 'waiting' && amIHost) {
               // A: Online Duel (Auto-start at 2)
               if (data.gameMode === 'online_duel' && playerCount === 2) {
                 RoomService.updateRoomStatus(id, 'playing');
               }
               // B: Online Royale (Auto-start at 10)
               if (data.gameMode === 'online_royale' && playerCount === 10) {
                 RoomService.updateRoomStatus(id, 'playing');
               }
            }

            if (data.status === 'playing' && isSuccessfullyJoined.current) {
              hasJoinedGame.current = true;
              router.replace(`/game/${id}`);
            }
          }
        });

      } catch (error) {
        console.error("Join Error:", error);
        Alert.alert("Access Denied", error.message || "Could not join room.");
        router.replace('/'); 
      }
    };

    initLobbyAndListen();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [id]);

  const handleStartGame = async () => {
    if (!roomData) return;
    await RoomService.updateRoomStatus(id, 'playing');
  };

  const handleLeaveRoom = async () => {
    // Optional: Add logic here to remove player from DB if desired
    // For now, simply navigate back to home
    router.replace('/');
  };

  if (!roomData) return (
    <ScreenWrapper style={styles.center}>
      <ActivityIndicator size="large" color="#fff" />
      <Text style={styles.loadingText}>Connecting...</Text>
    </ScreenWrapper>
  );

  const isHost = roomData.players && roomData.players.length > 0 && roomData.players[0].name === currentUser;
  const isOnlineDuel = roomData.gameMode === 'online_duel';
  const isOnlineRoyale = roomData.gameMode === 'online_royale';
  const playerCount = roomData.players.length;

  // 👇 LOGIC FIX: When can the Host see the Start Button?
  let canHostStart = isHost;

  // 1. In Online 1v1, Host CANNOT start if alone. Must wait for auto-start or 2nd player.
  if (isOnlineDuel && playerCount < 2) canHostStart = false;

  // 2. In Royale, Host CANNOT start if alone. Must wait for at least 1 opponent.
  // (But they CAN start early with 3, 4, 5 players if they want)
  if (isOnlineRoyale && playerCount < 2) canHostStart = false;

  
  // Decide what text to show if waiting
  let waitingText = "Waiting for Host...";
  if (isOnlineDuel) waitingText = "Searching for opponent...";
  if (isOnlineRoyale) waitingText = `Waiting for players (${playerCount}/10)...`;
  // If I am Host but blocked from starting (e.g. alone in Royale)
  if (isHost && !canHostStart) waitingText = "Waiting for opponents...";

  return (
    <ScreenWrapper style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.roomCodeLabel}>
          {(isOnlineDuel || isOnlineRoyale) ? "MATCHMAKING" : "ROOM CODE"}
        </Text>
        <Text style={styles.roomCode}>{id}</Text>
        
        {isOnlineRoyale && (
          <View style={styles.billBadge}>
            <Text style={styles.billText}>🏆 10 PLAYERS 🏆</Text>
          </View>
        )}

        {roomData.gameMode === 'bill_split' && roomData.totalBill && (
          <View style={styles.billBadge}>
            <Text style={styles.billText}>💰 BILL: ${roomData.totalBill}</Text>
          </View>
        )}
      </View>

      <Text style={styles.label}>PLAYERS ({playerCount})</Text>
      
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
        {/* LOGIC: Show Button ONLY if Host AND satisfied conditions */}
        {canHostStart ? (
          <CartoonButton title="START GAME" onPress={handleStartGame} />
        ) : (
          <View style={styles.waitingBadge}>
            <ActivityIndicator color="white" style={{ marginRight: 10 }} />
            <Text style={styles.waitingText}>{waitingText}</Text>
          </View>
        )}
        
        {/* Hint for Royale Host */}
        {canHostStart && isOnlineRoyale && playerCount < 10 && (
           <Text style={styles.hint}>Waiting for more... or Start now!</Text>
        )}

        {/* 👇 NEW BACK BUTTON */}
        <View style={{ marginTop: 15 }}>
          <CartoonButton 
            title="LEAVE ROOM" 
            variant="secondary" // Or "danger" if you have that variant
            onPress={handleLeaveRoom} 
            style={{ height: 50 }}
            textStyle={{ fontSize: 16 }}
          />
        </View>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { alignItems: 'center', marginTop: 40, marginBottom: 30 },
  roomCodeLabel: { color: 'white', fontSize: 16, opacity: 0.8 },
  roomCode: { color: '#FFD700', fontSize: 60, fontWeight: '900', letterSpacing: 5 },
  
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
  hint: { color: 'white', textAlign: 'center', marginTop: 10, opacity: 0.8 },
  loadingText: { color: 'white', marginTop: 10, fontSize: 18 }
});