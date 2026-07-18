import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import ScreenWrapper from '../../components/ScreenWrapper';
import CartoonButton from '../../components/CartoonButton';
import CartoonIcon from '../../components/CartoonIcon';
import LoadingScreen from '../../components/LoadingScreen';
import RoomService from '../../services/RoomService';
import RankService from '../../services/RankService';
import { UserService } from '../../services/UserService';
import { useAlert } from '../../context/AlertContext';
import { raceWithTimeout } from '../../utils/promiseUtils';
import { isOnlineMode, capacityFor } from '../../constants/GameModes';
import { COLORS, TIMINGS } from '../../constants/theme';
import { t } from '../../utils/i18n';

export default function LobbyScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { showAlert } = useAlert();
  const [roomData, setRoomData] = useState(null);
  const [myPlayerId, setMyPlayerId] = useState(null); // 🆔 = auth uid (v2 სქემა)

  const hasJoinedGame = useRef(false);
  const isSuccessfullyJoined = useRef(false);
  const autoStartTimerRef = useRef(null);
  const myPlayerIdRef = useRef(null);
  const presenceCancelRef = useRef(null); // 🔌 onDisconnect-ის გაუქმების ფუნქცია
  const cancelledRef = useRef(false);     // 🛑 ეკრანი დაიხურა სანამ join მიდიოდა
  const rejoiningRef = useRef(false);     // 🔁 ავტო-დაბრუნება მიმდინარეობს

  // 🔁 ქსელის ციმციმზე onDisconnect-მა შეიძლება ოთახიდან წაგვშალოს, სანამ ლობიში ვსხედვართ —
  // ხელახლა ვუერთდებით (uid-გასაღების წყალობით იგივე ჩანაწერი აღდგება)
  const rejoinRoom = async () => {
    if (rejoiningRef.current || cancelledRef.current || hasJoinedGame.current) return;
    rejoiningRef.current = true;
    try {
      const name = await UserService.getUserName();
      const userId = await UserService.getUserId();
      const [rank, stats] = await Promise.all([RankService.getRank(userId), UserService.getLocalStats()]);
      await RoomService.joinRoom(id, name, stats, rank, userId);
      // 🛡️ თუ თამაშში უკვე გადავედით, node უნდა დარჩეს! (leaveRoom აქ თამაშს დაანგრევდა)
      if (cancelledRef.current && !hasJoinedGame.current) {
        RoomService.leaveRoom(id, userId);
        return;
      }
      if (cancelledRef.current) return;
      presenceCancelRef.current = RoomService.registerPresence(id, userId);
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
        const name = await UserService.getUserName();

        const userId = await UserService.getUserId();
        const [rank, stats] = await Promise.all([
          RankService.getRank(userId),
          UserService.getLocalStats(),
        ]);

        // ⏳ timeout-ით, რომ "Connecting..." ცუდ ინტერნეტზე უსასრულო არ გახდეს
        await raceWithTimeout(
          RoomService.joinRoom(id, name, stats, rank, userId),
          TIMINGS.NETWORK_TIMEOUT_MS,
          'JOIN_TIMEOUT'
        );

        // 🛑 სანამ join მთავრდებოდა, მომხმარებელი გავიდა — ჩანაწერი მაშინვე იშლება
        if (cancelledRef.current) {
          RoomService.leaveRoom(id, userId);
          return;
        }

        isSuccessfullyJoined.current = true;
        myPlayerIdRef.current = userId;
        setMyPlayerId(userId);

        // 🔌 გათიშვისას სერვერი თვითონ წაგვშლის — მოწინააღმდეგე მოჩვენებას ვეღარ ნახავს
        presenceCancelRef.current = RoomService.registerPresence(id, userId);

        // 🎧 Listen to updates
        unsubscribe = RoomService.listenToRoom(id, (data) => {
          if (hasJoinedGame.current) return;

          if (data) {
            setRoomData(data);

            const amIPresent = data.players?.some(p => p.id === myPlayerIdRef.current);

            // 🔁 ჩვენი ჩანაწერი გაქრა (onDisconnect-მა წაშალა)? დავბრუნდეთ.
            if (isSuccessfullyJoined.current && data.status === 'waiting' && data.players && !amIPresent) {
              rejoinRoom();
            }

            // 🤖 AUTO-START — მხოლოდ აქტიური (left-ის გარეშე) მოთამაშეები ითვლება,
            // თორემ ძველი "წასული" ჩანაწერი მოჩვენებასთან თამაშს დაიწყებდა
            const activePlayers = (data.players || []).filter(p => !p.left);
            const playerCount = activePlayers.length;
            const amIHost = activePlayers.length > 0 && activePlayers[0].id === myPlayerIdRef.current;
            const online = isOnlineMode(data.gameMode);

            // 🔧 onDisconnect-ის წაშლა playerCount-ს ვერ აკლებს — ჰოსტი ასწორებს
            if (amIHost && typeof data.playerCount === 'number' && data.playerCount !== (data.players || []).length) {
              RoomService.reconcilePlayerCount(id, (data.players || []).length);
            }

            if (online && data.status === 'waiting' && amIHost) {
              if (playerCount >= capacityFor(data.gameMode) && !autoStartTimerRef.current) {
                autoStartTimerRef.current = setTimeout(() => {
                  RoomService.updateRoomStatus(id, 'playing');
                }, TIMINGS.AUTOSTART_DELAY_MS);
              } else if (playerCount < capacityFor(data.gameMode) && autoStartTimerRef.current) {
                // ⏹️ მოწინააღმდეგე გავიდა სანამ თაიმერი ითვლიდა — გაშვება გაუქმდეს
                clearTimeout(autoStartTimerRef.current);
                autoStartTimerRef.current = null;
              }
            }

            // 🚀 NAVIGATE TO GAME — მხოლოდ თუ ჩვენც ოთახში ვართ (თორემ სხვის თამაშში შევიჭრებოდით)
            if (data.status === 'playing' && isSuccessfullyJoined.current && amIPresent) {
              hasJoinedGame.current = true;
              if (autoStartTimerRef.current) clearTimeout(autoStartTimerRef.current);
              // თამაშისას ლობის presence ითიშება — თამაშს საკუთარი აქვს
              if (presenceCancelRef.current) {
                presenceCancelRef.current();
                presenceCancelRef.current = null;
              }
              router.replace(`/game/${id}`);
            }
          }
        });

      } catch (error) {
        if (cancelledRef.current) return; // ეკრანი უკვე დახურულია
        console.error('Join Error:', error);

        let title = t('lobby.accessDenied');
        let message = error.message || t('lobby.joinFailed');

        if (message === 'ROOM_NOT_FOUND' || message.includes('does not exist')) {
          title = t('lobby.roomNotFound');
          message = t('lobby.roomNotFoundMsg');
        } else if (message === 'ROOM_FULL') {
          message = t('lobby.roomFull');
        } else if (message === 'GAME_IN_PROGRESS') {
          message = t('lobby.gameInProgress');
        } else if (message === 'JOIN_TIMEOUT') {
          title = t('lobby.connectionProblem');
          message = t('lobby.connectionProblemMsg');
        }

        showAlert(title, message, [{ text: t('common.ok'), onPress: () => router.replace('/') }]);
      }
    };

    initLobbyAndListen();

    return () => {
      cancelledRef.current = true;
      if (unsubscribe) unsubscribe();
      if (autoStartTimerRef.current) clearTimeout(autoStartTimerRef.current);
      // ლობიდან თამაშში გადაუსვლელად გასვლა = ოთახის დატოვება.
      // ⚠️ presence განზრახ არ უქმდება: leaveRoom-ის remove რომ ვერ მიაღწიოს,
      // armed onDisconnect სერვერზე სარეზერვო გამწმენდია.
      if (!hasJoinedGame.current && isSuccessfullyJoined.current && myPlayerIdRef.current) {
        RoomService.leaveRoom(id, myPlayerIdRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- id-ზე remount საკმარისია; დანარჩენი ref-ებია
  }, [id]);

  const handleStartGame = async () => {
    if (!roomData) return;
    await RoomService.updateRoomStatus(id, 'playing');
  };

  const handleLeaveRoom = () => {
    // ოთახიდან წაშლას unmount cleanup აკეთებს — აქ მხოლოდ ნავიგაციაა
    router.replace('/');
  };

  const getWinRate = (wins, games) => {
    if (!games || games === 0) return '—'; // ახალბედას "0%" ნაცვლად ნეიტრალური ტირე
    return `${Math.round((wins / games) * 100)}%`;
  };

  // 🔄 LOADING STATE
  if (!roomData) {
    return <LoadingScreen message={t('lobby.connecting')} />;
  }

  // 🧠 DERIVED STATE
  const isHost = roomData.players?.length > 0 && roomData.players[0].id === myPlayerId;
  const online = isOnlineMode(roomData.gameMode);
  const playerCount = roomData.players.length;
  const maxPlayers = capacityFor(roomData.gameMode);

  let statusText = t('lobby.waitingHost');
  if (online) {
    statusText = playerCount >= maxPlayers
      ? t('lobby.startingGame')
      : t('lobby.searching', { count: playerCount, max: maxPlayers });
  } else if (isHost) {
    statusText = t('lobby.waitingPlayers');
  }

  const showStartButton = isHost && !online;

  return (
    <ScreenWrapper style={styles.container}>

      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.roomCodeLabel}>
          {online ? t('lobby.matchmaking') : t('lobby.roomCode')}
        </Text>
        <Text style={styles.roomCode}>{id}</Text>

        {roomData.gameMode === 'bill_split' && roomData.totalBill && (
          <View style={styles.billBadge}>
            <Text style={styles.billText}>💰 {t('lobby.bill')}: ${roomData.totalBill}</Text>
          </View>
        )}
      </View>

      <Text style={styles.label}>{t('lobby.players')} ({playerCount})</Text>

      {/* PLAYER LIST */}
      <FlatList
        data={roomData.players.filter(p => !p.left)}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => {
          const winRate = getWinRate(item.wins || 0, item.gamesPlayed || 0);
          const hasGames = winRate !== '—';
          const isMe = item.id === myPlayerId;
          const displayName = item.name || 'Player'; // 🛡️ დაზიანებული ჩანაწერი რომ არ დაქრაშოს

          return (
            <View style={[styles.playerCard, isMe && styles.myCard]}>
              <View style={styles.leftSection}>
                <View style={{ marginRight: 12 }}>
                  <CartoonIcon
                    text={displayName.charAt(0)}
                    size={45}
                    color={isMe ? COLORS.green : (index === 0 ? COLORS.gold : COLORS.blue)}
                  />
                </View>
                <View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    {index === 0 && <Text style={styles.crown}>👑</Text>}
                    <Text style={styles.playerName}>{displayName}</Text>
                    {isMe && <Text style={styles.youTag}>{t('lobby.youTag')}</Text>}
                  </View>
                  {/* 🏆 RANK + WINRATE */}
                  <View style={styles.statsRow}>
                    <View style={styles.rankBadge}>
                      <Text style={styles.rankLabel}>{t('lobby.rank')}</Text>
                      <Text style={styles.rankValue}>{item.rank !== undefined ? item.rank : '---'}</Text>
                    </View>
                    <View style={styles.winRateContainer}>
                      <Text style={styles.winRateLabel}>{t('lobby.winRate')}</Text>
                      <Text style={[styles.winRateValue, { color: !hasGames ? COLORS.textFaint : (parseInt(winRate, 10) >= 50 ? COLORS.green : COLORS.orange) }]}>
                        {winRate}
                      </Text>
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
        {showStartButton && (
          <CartoonButton title={t('lobby.startGame')} onPress={handleStartGame} />
        )}

        {!showStartButton && (
          <View style={styles.waitingBadge}>
            <ActivityIndicator color={COLORS.white} style={{ marginRight: 10 }} />
            <Text style={styles.waitingText}>{statusText}</Text>
          </View>
        )}

        <View style={{ marginTop: 15 }}>
          <CartoonButton
            title={t('lobby.leaveRoom')}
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
  header: { alignItems: 'center', marginTop: 40, marginBottom: 30 },
  roomCodeLabel: { color: COLORS.white, fontSize: 16, opacity: 0.8 },
  roomCode: { color: COLORS.gold, fontSize: 60, fontWeight: '900', letterSpacing: 5 },

  billBadge: { backgroundColor: COLORS.gold, paddingHorizontal: 15, paddingVertical: 5, borderRadius: 15, marginTop: 10 },
  billText: { fontWeight: '900', color: COLORS.text, fontSize: 16 },

  label: { color: COLORS.white, fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  list: { gap: 10, paddingBottom: 20 },

  playerCard: {
    backgroundColor: COLORS.white, padding: 10, borderRadius: 20,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, elevation: 2
  },
  myCard: { borderWidth: 2, borderColor: COLORS.green },

  leftSection: { flexDirection: 'row', alignItems: 'center' },

  crown: { fontSize: 14, marginRight: 5 },
  playerName: { fontSize: 18, fontWeight: '900', color: COLORS.text },
  youTag: { color: COLORS.green, fontWeight: 'bold', fontSize: 12, marginLeft: 5 },

  statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 10 },

  rankBadge: { backgroundColor: COLORS.badgeBg, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, alignItems: 'center' },
  rankLabel: { fontSize: 8, color: COLORS.textFaint, fontWeight: 'bold' },
  rankValue: { fontSize: 12, fontWeight: '900', color: COLORS.text },

  winRateContainer: { alignItems: 'center' },
  winRateLabel: { fontSize: 8, color: COLORS.textMuted, fontWeight: 'bold' },
  winRateValue: { fontSize: 12, fontWeight: '900' },

  footer: { marginTop: 20, marginBottom: 40 },
  waitingBadge: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.cardBg, padding: 15, borderRadius: 15 },
  waitingText: { color: COLORS.white, fontSize: 16, fontWeight: '600', fontStyle: 'italic', textTransform: 'uppercase' },
});
