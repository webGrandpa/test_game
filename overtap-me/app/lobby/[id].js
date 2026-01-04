import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenWrapper from '../../components/ScreenWrapper';
import CartoonButton from '../../components/CartoonButton';
import CartoonIcon from '../../components/CartoonIcon'; // 👈 1. Import Icon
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
        
        // Join Room
        const newPlayerId = await RoomService.joinRoom(id, name);
        isSuccessfullyJoined.current = true;
        await AsyncStorage.setItem('currentUserId', newPlayerId);

        // Listen to updates
        unsubscribe = RoomService.listenToRoom(id, (data) => {
          if (hasJoinedGame.current) return; 

          if (data) {
            setRoomData(data);

            // AUTO-START LOGIC
            const playerCount = data.players ? data.players.length : 0;
            const amIHost = data.players && data.players[0].name === name;

            if (data.status === 'waiting' && amIHost) {
               if (data.gameMode === 'online_duel' && playerCount === 2) {
                 RoomService.updateRoomStatus(id, 'playing');
               }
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
    router.replace('/');
  };

  // 🧮 HELPER: Calculate Win Rate
  const getWinRate = (wins, games) => {
    if (!games || games === 0) return "0%";
    const rate = Math.round((wins / games) * 100);
    return `${rate}%`;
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

  let canHostStart = isHost;
  if (isOnlineDuel && playerCount < 2) canHostStart = false;
  if (isOnlineRoyale && playerCount < 2) canHostStart = false;
  
  let waitingText = "Waiting for Host...";
  if (isOnlineDuel) waitingText = "Searching for opponent...";
  if (isOnlineRoyale) waitingText = `Waiting for players (${playerCount}/10)...`;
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
        renderItem={({ item, index }) => {
          // 🏆 Calculate Stats for UI
          const winRate = getWinRate(item.wins || 0, item.gamesPlayed || 0);
          const isMe = item.name === currentUser;

          return (
            <View style={[styles.playerCard, isMe && styles.myCard]}>
              
              <View style={styles.leftSection}>
                {/* 2. New Icon Logic */}
                <View style={{ marginRight: 12 }}>
                    <CartoonIcon 
                        text={item.name.charAt(0)} 
                        size={45} 
                        color={isMe ? "#4CD964" : (index === 0 ? "#FFD700" : "#4FACFE")}
                    />
                </View>

                <View>
                    <View style={{flexDirection:'row', alignItems:'center'}}>
                        {index === 0 && <Text style={styles.crown}>👑</Text>}
                        <Text style={styles.playerName}>{item.name}</Text>
                        {isMe && <Text style={styles.youTag}>(YOU)</Text>}
                    </View>
                    
                    {/* 3. WIN RATE BADGE */}
                    <View style={styles.winRateContainer}>
                        <Text style={styles.winRateLabel}>WIN RATE:</Text>
                        <Text style={[
                            styles.winRateValue, 
                            // Color code: High (>50%) is Green, Low is Orange
                            { color: parseInt(winRate) >= 50 ? '#4CD964' : '#FFA500' }
                        ]}>{winRate}</Text>
                    </View>
                </View>
              </View>

            </View>
          );
        }}
      />

      <View style={styles.footer}>
        {canHostStart ? (
          <CartoonButton title="START GAME" onPress={handleStartGame} />
        ) : (
          <View style={styles.waitingBadge}>
            <ActivityIndicator color="white" style={{ marginRight: 10 }} />
            <Text style={styles.waitingText}>{waitingText}</Text>
          </View>
        )}
        
        {canHostStart && isOnlineRoyale && playerCount < 10 && (
           <Text style={styles.hint}>Waiting for more... or Start now!</Text>
        )}

        <View style={{ marginTop: 15 }}>
          <CartoonButton 
            title="LEAVE ROOM" 
            variant="secondary" 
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
  
  playerCard: { 
    backgroundColor: 'white', padding: 10, borderRadius: 20, 
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', 
    marginBottom: 8,
    shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.1, elevation: 2
  },
  myCard: { borderWidth: 2, borderColor: '#4CD964' }, // Green border for me

  leftSection: { flexDirection: 'row', alignItems: 'center' },
  
  crown: { fontSize: 14, marginRight: 5 },
  playerName: { fontSize: 18, fontWeight: '900', color: '#333' },
  youTag: { color: '#4CD964', fontWeight: 'bold', fontSize: 12, marginLeft: 5 },

  // Win Rate Styles
  winRateContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  winRateLabel: { fontSize: 10, color: '#888', fontWeight: 'bold', marginRight: 4 },
  winRateValue: { fontSize: 12, fontWeight: '900' },
  
  footer: { marginTop: 20, marginBottom: 40 },
  waitingBadge: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', padding: 15, borderRadius: 15 },
  waitingText: { color: 'white', fontSize: 16, fontWeight: '600', fontStyle: 'italic' },
  hint: { color: 'white', textAlign: 'center', marginTop: 10, opacity: 0.8 },
  loadingText: { color: 'white', marginTop: 10, fontSize: 18 }
});