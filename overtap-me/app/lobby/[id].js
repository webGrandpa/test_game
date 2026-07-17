import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenWrapper from '../../components/ScreenWrapper';
import CartoonButton from '../../components/CartoonButton';
import CartoonIcon from '../../components/CartoonIcon';
import RoomService from '../../services/RoomService';
import RankService from '../../services/RankService'; // 👈 Import
import { UserService } from '../../services/UserService'; // 👈 Import
import { useAlert } from '../../context/AlertContext';
import { raceWithTimeout } from '../../utils/promiseUtils';

export default function LobbyScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { showAlert } = useAlert();
  const [roomData, setRoomData] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [myPlayerId, setMyPlayerId] = useState(null); // 🆔 ჩემი player id ოთახში (სახელით შედარება კოლიზიებს იწვევდა)

  const hasJoinedGame = useRef(false);
  const isSuccessfullyJoined = useRef(false);
  const autoStartTimerRef = useRef(null); // ⏱️ Ref for delay
  const myPlayerIdRef = useRef(null);
  const presenceCancelRef = useRef(null); // 🔌 onDisconnect-ის გაუქმების ფუნქცია
  const cancelledRef = useRef(false);     // 🛑 ეკრანი დაიხურა სანამ join მიდიოდა
  const rejoiningRef = useRef(false);     // 🔁 ავტო-დაბრუნება მიმდინარეობს

  // 🔁 ქსელის ციმციმზე onDisconnect-მა შეიძლება ოთახიდან წაგვშალოს, სანამ ლობიში ვსხედვართ —
  // ხელახლა ვუერთდებით (deviceId-ის dedupe-ის წყალობით უსაფრთხოა)
  const rejoinRoom = async () => {
    if (rejoiningRef.current || cancelledRef.current || hasJoinedGame.current) return;
    rejoiningRef.current = true;
    try {
      const name = await AsyncStorage.getItem('userName') || 'Unknown';
      const userId = await UserService.getUserId();
      const [rank, stats] = await Promise.all([RankService.getRank(userId), UserService.getLocalStats()]);
      const newPlayerId = await RoomService.joinRoom(id, name, stats, rank, userId);
      if (cancelledRef.current) {
        RoomService.leaveRoom(id, newPlayerId);
        return;
      }
      myPlayerIdRef.current = newPlayerId;
      setMyPlayerId(newPlayerId);
      await AsyncStorage.setItem('currentUserId', newPlayerId);
      presenceCancelRef.current = RoomService.registerPresence(id, newPlayerId);
      console.log('🔁 Rejoined room after disconnect cleanup');
    } catch (error) {
      console.warn('Rejoin failed:', error);
    } finally {
      rejoiningRef.current = false;
    }
  };

  useEffect(() => {
    let unsubscribe = null;

    const initLobbyAndListen = async () => {
      if (!id) return;

      try {
        const name = await AsyncStorage.getItem('userName') || 'Unknown';
        setCurrentUser(name);

        // 1. Fetch Rank + Local Stats (პარალელურად — ერთმანეთზე არ არიან დამოკიდებული)
        const userId = await UserService.getUserId();
        const [rank, stats] = await Promise.all([
          RankService.getRank(userId),
          UserService.getLocalStats(), // 📊 რეალური wins/gamesPlayed (0%-ის მაგივრად)
        ]);

        // 2. Join Room (Pass Rank + Stats + deviceId) — ⏳ timeout-ით, რომ "Connecting..."
        // ცუდ ინტერნეტზე უსასრულო არ გახდეს
        const newPlayerId = await raceWithTimeout(
          RoomService.joinRoom(id, name, stats, rank, userId),
          15000,
          'JOIN_TIMEOUT'
        );

        // 🛑 სანამ join მთავრდებოდა, მომხმარებელი გავიდა (back) — ჩანაწერი მაშინვე წაიშალოს,
        // თორემ მოჩვენებად დარჩებოდა და listener-იც გაჟონავდა
        if (cancelledRef.current) {
          RoomService.leaveRoom(id, newPlayerId);
          return;
        }

        isSuccessfullyJoined.current = true;
        myPlayerIdRef.current = newPlayerId;
        setMyPlayerId(newPlayerId);
        await AsyncStorage.setItem('currentUserId', newPlayerId);

        // 🔌 კავშირის გაწყვეტისას (კრაში/ინტერნეტი) სერვერი თვითონ წაგვშლის ოთახიდან —
        // მოწინააღმდეგე "მოჩვენება"-მოთამაშეს ვეღარ დაინახავს
        presenceCancelRef.current = RoomService.registerPresence(id, newPlayerId);

        // 3. Listen to updates
        unsubscribe = RoomService.listenToRoom(id, (data) => {
          if (hasJoinedGame.current) return;

          if (data) {
            setRoomData(data);

            // 🔁 ჩვენი ჩანაწერი გაქრა (onDisconnect-მა წაშალა ქსელის ციმციმზე)? დავბრუნდეთ.
            if (
              isSuccessfullyJoined.current &&
              data.status === 'waiting' &&
              data.players &&
              !data.players.some(p => p.id === myPlayerIdRef.current)
            ) {
              rejoinRoom();
            }

            // 🤖 AUTO-START LOGIC (For Online Modes Only)
            const playerCount = data.players ? data.players.length : 0;
            const amIHost = data.players && data.players.length > 0 && data.players[0].id === newPlayerId;
            const isOnline = data.gameMode?.startsWith('online');

            // Define thresholds
            const requiredPlayers = data.gameMode === 'online_royale' ? 5 : 2;

            // Only the host triggers the start to prevent double-writes
            if (isOnline && data.status === 'waiting' && amIHost) {
               if (playerCount >= requiredPlayers) {
                 // 🛑 DELAY START by 1.5s
                 if (!autoStartTimerRef.current) {
                     console.log("🤖 Room Full. Starting in 1.5s...");
                     autoStartTimerRef.current = setTimeout(() => {
                         RoomService.updateRoomStatus(id, 'playing');
                     }, 1500);
                 }
               }
            }

            // 🚀 NAVIGATE TO GAME
            if (data.status === 'playing' && isSuccessfullyJoined.current) {
              hasJoinedGame.current = true;
              if (autoStartTimerRef.current) clearTimeout(autoStartTimerRef.current);
              // თამაშისას presence ითიშება — ქსელის წამიერმა წყვეტამ მოთამაშე რომ არ წაშალოს
              if (presenceCancelRef.current) {
                presenceCancelRef.current();
                presenceCancelRef.current = null;
              }
              router.replace(`/game/${id}`);
            }
          }
        });

      } catch (error) {
        if (cancelledRef.current) return; // ეკრანი უკვე დახურულია — ალერტი აღარ გვჭირდება
        console.error("Join Error:", error);

        let title = "Access Denied";
        let message = error.message || "Could not join room.";

        // 🛑 Handle Specific 404 Error
        if (message.includes("does not exist") || message.includes("not found")) {
            title = "Room Not Found";
            message = "Check the room code and try again.";
        } else if (message === 'JOIN_TIMEOUT') {
            title = "Connection Problem";
            message = "Could not reach the server. Check your internet and try again.";
        }

        showAlert(title, message, [{ text: "OK", onPress: () => router.replace('/') }]);
      }
    };

    initLobbyAndListen();

    return () => {
      cancelledRef.current = true;
      if (unsubscribe) unsubscribe();
      if (autoStartTimerRef.current) clearTimeout(autoStartTimerRef.current);
      // ლობიდან თამაშში გადაუსვლელად გასვლა (LEAVE, back, ა.შ.) = ოთახის დატოვება.
      // ⚠️ presence აქ განზრახ არ უქმდება: leaveRoom-ის remove რომ ვერ მიაღწიოს
      // (მაგ. აპი მაშინვე დაიხურა), armed onDisconnect სერვერზე სარეზერვო გამწმენდია.
      if (!hasJoinedGame.current && isSuccessfullyJoined.current && myPlayerIdRef.current) {
        RoomService.leaveRoom(id, myPlayerIdRef.current);
      }
    };
  }, [id]);

  const handleStartGame = async () => {
    if (!roomData) return;
    await RoomService.updateRoomStatus(id, 'playing');
  };

  const handleLeaveRoom = () => {
    // ოთახიდან წაშლას unmount cleanup აკეთებს (ზემოთ) — აქ მხოლოდ ნავიგაციაა
    router.replace('/');
  };

  const getWinRate = (wins, games) => {
    if (!games || games === 0) return "—"; // ახალბედას "0%" ნაცვლად ნეიტრალური ტირე
    const rate = Math.round((wins / games) * 100);
    return `${rate}%`;
  };

  // 🔄 LOADING STATE
  if (!roomData) return (
    <ScreenWrapper style={styles.center}>
      <ActivityIndicator size="large" color="#fff" />
      <Text style={styles.loadingText}>Connecting...</Text>
    </ScreenWrapper>
  );

  // 🧠 DERIVED STATE — id-ით და არა სახელით (ერთნაირი სახელები host-ს ვერ არევენ)
  const isHost = roomData.players && roomData.players.length > 0 && roomData.players[0].id === myPlayerId;
  const isOnline = roomData.gameMode?.startsWith('online');
  const playerCount = roomData.players.length;
  const maxPlayers = roomData.gameMode === 'online_royale' ? 5 : 2;

  // 🎨 DYNAMIC TEXT
  let statusText = "WAITING FOR HOST...";
  if (isOnline) {
    statusText = `SEARCHING... (${playerCount}/${maxPlayers})`;
    if (playerCount >= maxPlayers) statusText = "STARTING GAME...";
  } else if (isHost) {
    statusText = "WAITING FOR PLAYERS...";
  }

  // 🛡️ BUTTON LOGIC: Only show Start Button for PRIVATE rooms where I am HOST
  const showStartButton = isHost && !isOnline;

  return (
    <ScreenWrapper style={styles.container}>
      
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.roomCodeLabel}>
          {isOnline ? "MATCHMAKING" : "ROOM CODE"}
        </Text>
        <Text style={styles.roomCode}>{id}</Text>
        
        {roomData.gameMode === 'bill_split' && roomData.totalBill && (
          <View style={styles.billBadge}>
            <Text style={styles.billText}>💰 BILL: ${roomData.totalBill}</Text>
          </View>
        )}
      </View>

      <Text style={styles.label}>PLAYERS ({playerCount})</Text>
      
      {/* PLAYER LIST */}
      <FlatList
        data={roomData.players}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => {
          const winRate = getWinRate(item.wins || 0, item.gamesPlayed || 0);
          const hasGames = winRate !== '—';
          const isMe = item.id === myPlayerId;
          const displayName = item.name || 'Player'; // 🛡️ დაზიანებული ჩანაწერი რომ არ დაქრაშოს
          const playerRank = item.rank !== undefined ? item.rank : "---";

          return (
            <View style={[styles.playerCard, isMe && styles.myCard]}>
              <View style={styles.leftSection}>
                <View style={{ marginRight: 12 }}>
                    <CartoonIcon
                        text={displayName.charAt(0)}
                        size={45}
                        color={isMe ? "#4CD964" : (index === 0 ? "#FFD700" : "#4FACFE")}
                    />
                </View>
                <View>
                    <View style={{flexDirection:'row', alignItems:'center'}}>
                        {index === 0 && <Text style={styles.crown}>👑</Text>}
                        <Text style={styles.playerName}>{displayName}</Text>
                        {isMe && <Text style={styles.youTag}>(YOU)</Text>}
                    </View>
                    {/* 🏆 NEW: RANK + WINRATE */}
                    <View style={styles.statsRow}>
                         <View style={styles.rankBadge}>
                            <Text style={styles.rankLabel}>RANK</Text>
                            <Text style={styles.rankValue}>{playerRank}</Text>
                         </View>
                         <View style={styles.winRateContainer}>
                            <Text style={styles.winRateLabel}>WIN RATE</Text>
                            {/* ახალბედას '—' ნაცრისფრად — 0% ნარინჯისფერი "ცუდ მოთამაშედ" იკითხებოდა */}
                            <Text style={[styles.winRateValue, { color: !hasGames ? '#999' : (parseInt(winRate) >= 50 ? '#4CD964' : '#FFA500') }]}>{winRate}</Text>
                         </View>
                    </View>
                </View>
              </View>
            </View>
          );
        }}
      />

      {/* FOOTER */}
      <View style={styles.footer}>
        
        {/* 1. START BUTTON (Private Host Only) */}
        {showStartButton && (
          <CartoonButton title="START GAME" onPress={handleStartGame} />
        )}

        {/* 2. WAITING STATUS (Everyone Else + Online Modes) */}
        {!showStartButton && (
          <View style={styles.waitingBadge}>
            <ActivityIndicator color="white" style={{ marginRight: 10 }} />
            <Text style={styles.waitingText}>{statusText}</Text>
          </View>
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
  myCard: { borderWidth: 2, borderColor: '#4CD964' }, 

  leftSection: { flexDirection: 'row', alignItems: 'center' },
  
  crown: { fontSize: 14, marginRight: 5 },
  playerName: { fontSize: 18, fontWeight: '900', color: '#333' },
  youTag: { color: '#4CD964', fontWeight: 'bold', fontSize: 12, marginLeft: 5 },

  statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 10 },
  
  rankBadge: { backgroundColor: '#F0F0F0', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, alignItems:'center' },
  rankLabel: { fontSize: 8, color: '#999', fontWeight: 'bold' },
  rankValue: { fontSize: 12, fontWeight: '900', color: '#333' },

  winRateContainer: { alignItems: 'center' },
  winRateLabel: { fontSize: 8, color: '#888', fontWeight: 'bold' },
  winRateValue: { fontSize: 12, fontWeight: '900' },
  
  footer: { marginTop: 20, marginBottom: 40 },
  waitingBadge: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', padding: 15, borderRadius: 15 },
  waitingText: { color: 'white', fontSize: 16, fontWeight: '600', fontStyle: 'italic', textTransform: 'uppercase' },
  loadingText: { color: 'white', marginTop: 10, fontSize: 18 }
});