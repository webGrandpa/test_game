import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, BackHandler } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import ScreenWrapper from '../../components/ScreenWrapper';
import CartoonButton from '../../components/CartoonButton';
import ScreenTitle from '../../components/ScreenTitle';
import LoadingScreen from '../../components/LoadingScreen';
import RoomService from '../../services/RoomService';
import RankService from '../../services/RankService';
import { UserService } from '../../services/UserService';
import { useInterstitialAd } from '../../hooks/useInterstitialAd';
import { isOnlineMode, isBillSplitMode, isDuelMode, isPartyMode, getRankChange } from '../../constants/GameModes';
import { COLORS, FONTS, TIMINGS } from '../../constants/theme';
import { t } from '../../utils/i18n';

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

  // 🚨 Ref-ები — უსასრულო ციკლისა და race-ების თავიდან ასაცილებლად
  const hasProcessedResult = useRef(false);
  const fallbackTimerRef = useRef(null);
  const latestResultRef = useRef(null); // ბოლო snapshot-ის { gameMode, sortedPlayers }
  const isExitingRef = useRef(false);   // 🚪 გასვლა დაწყებულია — listener-ის ნავიგაცია ითიშება
  const roomDataRef = useRef(null);     // BackHandler-ის closure-ისთვის (state იქ გაყინულია)
  const rematchNavRef = useRef(false);  // 🚦 rematch-ლობიში მხოლოდ ერთხელ გადავდივართ

  const { showInterstitialAd } = useInterstitialAd();

  // 🆔 v2 სქემა: ოთახში player-ის გასაღები = auth uid = getUserId()
  const [myPlayerId, setMyPlayerId] = useState(null);
  const myPlayerIdRef = useRef(null);

  // 🏁 შედეგის საბოლოო დამუშავება (rank) — მხოლოდ ერთხელ
  function processFinalResult() {
    if (hasProcessedResult.current || !latestResultRef.current) return;
    hasProcessedResult.current = true;
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    const { gameMode, sortedPlayers } = latestResultRef.current;
    if (isOnlineMode(gameMode)) {
      handleRankUpdate(sortedPlayers);
    }
  }

  async function handleRankUpdate(sortedPlayers) {
     try {
        const myPlayer = sortedPlayers.find(p => p.id === myPlayerIdRef.current);
        const points = myPlayer ? (myPlayer.rankChange || 0) : 0;
        if (points !== 0) {
            await RankService.updateRank(myPlayerIdRef.current, points);
        }
     } catch (error) { console.warn('Rank update error:', error); }
  }

  // 🚦 ერთჯერადი ნავიგაცია rematch-ლობიში. აქ ორი გზა იყრის თავს: listener-ი
  // (announceRematchRoom-ის ლოკალური ექო მყისვე უვარდება) და handleRematch-ის
  // საკუთარი replace. ორივე რომ გასულიყო, lobby ორჯერ მაუნთდებოდა — პირველი
  // ინსტანციის cancel-cleanup მეორის player-ჩანაწერს შლიდა (uid ერთია!) და
  // deleteRoomIfEmpty ახალ ოთახსაც აქრობდა → ROOM_NOT_FOUND/ROOM_FULL.
  function goToRematchLobby(newRoomId) {
    if (rematchNavRef.current || isExitingRef.current) return;
    rematchNavRef.current = true;
    router.replace(`/lobby/${newRoomId}`);
  }

  const handleExit = () => {
    isExitingRef.current = true;
    // ↩️ ჩვენი დაკიდებული რევანშ-მოთხოვნა გაუქმდეს (ref-ით — BackHandler-ის closure-ში
    // state პირველი რენდერისაა და null იქნებოდა)
    const room = roomDataRef.current;
    if (room?.rematchStatus === 'requested' && room?.rematchRequester === myPlayerIdRef.current) {
        RoomService.cancelRematch(id);
    }
    // 🚪 მოწინააღმდეგემ იცოდეს, რომ წავედით
    if (myPlayerIdRef.current) {
        RoomService.markPlayerLeft(id, myPlayerIdRef.current);
    }
    // 🚨 ნავიგაცია რეკლამის დახურვისას (ან მაშინვე, თუ რეკლამა არ არის)
    showInterstitialAd(() => {
        router.replace('/');
    });
  };


  useEffect(() => {
    let unsubscribe = null;
    let cancelled = false;

    const init = async () => {
      const uid = await UserService.getUserId();
      if (cancelled) return;
      myPlayerIdRef.current = uid;
      setMyPlayerId(uid);

      // 🎧 LISTEN (Tie Resolution & Rematch რეალურ დროში)
      unsubscribe = RoomService.listenToRoom(id, (data) => {
      if (data) {
        roomDataRef.current = data;

        // 🚨 REMATCH? — ახალი ოთახის კოდი მუდმივი ველია (transient 'waiting'-ისგან
        // განსხვავებით coalesce-ს ვერ დაეკარგება); ორივე მოთამაშე მასზე გადადის
        if (data.rematchRoomId) {
            goToRematchLobby(data.rematchRoomId);
            return;
        }

        // 1. Process Players
        const playersArray = data.players || [];
        let sortedPlayers = [];

        // 2. Bill Split / Standard Sort
        if (isBillSplitMode(data.gameMode) && data.totalBill) {
            sortedPlayers = calculateBillSplit(playersArray, parseFloat(data.totalBill), data.splitMethod || 'standard');
        } else {
            sortedPlayers = [...playersArray].sort((a, b) => (b.score || 0) - (a.score || 0));

            // 🧠 რანკის ცვლილებები (ონლაინ რეჟიმები) — ქულების ცხრილი GameModes-შია
            if (isOnlineMode(data.gameMode)) {
                const isTie = sortedPlayers.length >= 2 && sortedPlayers[0].score === sortedPlayers[1].score;
                data.isTie = isTie;

                sortedPlayers = sortedPlayers.map((p, index) => ({
                    ...p,
                    rankChange: getRankChange(data.gameMode, {
                        isWinner: index === 0,
                        isPartOfTie: isTie && p.score === sortedPlayers[0].score,
                    }),
                }));
            }
        }

        // 🏳️ TIE RESOLUTION (ვინმემ დანებდა?)
        if (data.tieResolution && data.tieResolution.winnerId) {
             sortedPlayers.sort((a, b) => {
                 if (a.id === data.tieResolution.winnerId) return -1;
                 if (b.id === data.tieResolution.winnerId) return 1;
                 return (b.score || 0) - (a.score || 0);
             });
             data.isTie = false;
        }

        setCalculatedPlayers(sortedPlayers);
        setRoomData(data);
        latestResultRef.current = { gameMode: data.gameMode, sortedPlayers };

        // 🏁 rank ითვლება მხოლოდ მაშინ, როცა ყველამ დაასრულა —
        // თორემ ორივე კლიენტი საკუთარ თავს გამარჯვებულად თვლიდა
        const online = isOnlineMode(data.gameMode);
        const everyoneFinished = playersArray.length > 0 && playersArray.every(p => p.finished);

        if (!hasProcessedResult.current) {
          if (!online || everyoneFinished) {
            processFinalResult();
          } else if (!fallbackTimerRef.current) {
            // ⏳ fallback: მოწინააღმდეგე გაითიშა და finished ვერასდროს დადგება
            fallbackTimerRef.current = setTimeout(processFinalResult, TIMINGS.RESULTS_FALLBACK_MS);
          }
        }
      }
      setLoading(false);
      });
    };
    init();

    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      handleExit();
      return true;
    });

    return () => {
        cancelled = true;
        if (unsubscribe) unsubscribe();
        backHandler.remove();
        if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- id-ზე remount საკმარისია; handler-ები ref-ებზეა
  }, [id]);

  // ↩️ რევანშის მოთხოვნის გაუქმება — ლოდინის ბარათიდან გამოსასვლელად
  const handleCancelRematch = async () => {
      await RoomService.cancelRematch(id);
  };

  // 🔄 რევანში (TieBreaker-ის rematch + Revenge-ის accept): ახალი ოთახი იქმნება —
  // ძველის გადაყენება ghost-მდგომარეობებით სავსე იყო
  const handleRematch = async () => {
      const room = roomDataRef.current;
      if (!room) return;
      try {
          const newRoomId = await RoomService.createRoom(
              room.gameMode, room.totalBill || 0, room.customStake || '', room.splitMethod || 'standard'
          );
          await RoomService.announceRematchRoom(id, newRoomId);
          goToRematchLobby(newRoomId);
      } catch (error) {
          console.warn('Rematch failed:', error);
      }
  };

  const handleRequestRematch = async () => {
      await RoomService.requestRematch(id, myPlayerIdRef.current);
  };

  const handleDeclineRematch = async () => {
      await RoomService.declineRematch(id);
  };

  const handleGiveUp = async () => {
      // 3+ მოთამაშიან ფრეზე მოგება ყველაზე მაღალქულიან მოწინააღმდეგეს გადაეცემა
      const opponent = calculatedPlayers
          .filter(p => p.id !== myPlayerIdRef.current)
          .sort((a, b) => (b.score || 0) - (a.score || 0))[0];
      if (opponent) {
          await RoomService.resolveTie(id, opponent.id);
      }
  };

  if (loading || !roomData) {
    return <LoadingScreen message={t('results.calculating')} variant="home" />;
  }

  const billSplit = isBillSplitMode(roomData.gameMode);
  const isTie = !roomData.tieResolution && (roomData.isTie || (calculatedPlayers.length >= 2 && calculatedPlayers[0].score === calculatedPlayers[1].score && !billSplit));
  const online = isOnlineMode(roomData.gameMode);
  const party = isPartyMode(roomData.gameMode);
  const isWinner = calculatedPlayers.length > 0 && calculatedPlayers[0].id === myPlayerId;

  return (
    <ScreenWrapper style={styles.container} variant={billSplit ? 'bill_split' : 'home'}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        <ScreenTitle size={42} style={styles.title}>
          {billSplit ? t('results.paymentDue') : (isTie ? t('results.draw') : t('results.gameOver'))}
        </ScreenTitle>

        {billSplit && (
          <BillReceipt calculatedPlayers={calculatedPlayers} totalBill={roomData.totalBill} />
        )}

        {!billSplit && (
            <RankedResultsTable
                calculatedPlayers={calculatedPlayers}
                gameMode={roomData.gameMode}
                isTie={isTie}
            />
        )}

        {/* 🏷️ duel → წაგებულის სასჯელი; party → გამარჯვებულის ტიტული */}
        {!isTie && !billSplit && roomData.customStake && (roomData.gameMode === 'duel' || party) && (
            <View style={styles.stakeCard}>
                {party ? (
                    <>
                        <Text style={[styles.stakeTitle, { color: COLORS.green }]}>{t('results.winnersTitle')}</Text>
                        <Text style={styles.stakeText}>
                            <Text style={{ fontWeight: '900', color: COLORS.green }}>
                                {calculatedPlayers[0]?.name}
                            </Text>
                            {' '}{t('results.winnerIs')}
                        </Text>
                    </>
                ) : (
                    <>
                        <Text style={styles.stakeTitle}>{t('results.punishment')}</Text>
                        <Text style={styles.stakeText}>
                            <Text style={{ fontWeight: '900', color: COLORS.red }}>
                                {calculatedPlayers[calculatedPlayers.length - 1]?.name}
                            </Text>
                            {' '}{t('results.hasTo')}
                        </Text>
                    </>
                )}
                <Text style={styles.stakeValue}>{`"${roomData.customStake}"`}</Text>
            </View>
        )}

        {isTie && !online && (
            <TieBreakerSection onRematch={handleRematch} onGiveUp={handleGiveUp} />
        )}

        {!isTie && !billSplit && isDuelMode(roomData.gameMode) && (
            <RevengeSection
                rematchStatus={roomData.rematchStatus}
                rematchRequesterId={roomData.rematchRequester}
                currentUserId={myPlayerId}
                isWinner={isWinner}
                opponentLeft={calculatedPlayers.some(p => p.id !== myPlayerId && p.left)}
                onRequest={handleRequestRematch}
                onAccept={handleRematch}
                onDecline={handleDeclineRematch}
                onCancel={handleCancelRematch}
            />
        )}

        {/* 🚪 გასასვლელი ყოველთვის ჩანს — რევანშის ლოდინშიც */}
        {(!isTie || online) && (
            <View style={styles.footer}>
            <CartoonButton
                title={t('common.backToMenu')}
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

  title: { marginBottom: 20 },

  footer: { width: '100%', alignItems: 'center' },

  stakeCard: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 20,
    borderRadius: 20,
    width: '100%',
    maxWidth: 350,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 3,
    borderColor: COLORS.red,
    transform: [{ rotate: '-2deg' }]
  },
  stakeTitle: { fontFamily: FONTS.title, fontSize: 18, color: COLORS.red, marginBottom: 10 },
  stakeText: { fontSize: 16, color: COLORS.text, fontWeight: '600', marginBottom: 5, textAlign: 'center' },
  stakeValue: { fontFamily: FONTS.title, fontSize: 24, color: COLORS.text, textAlign: 'center', marginTop: 5 },
});
