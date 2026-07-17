import React, { useEffect, useState, useRef } from 'react'; // 👈 დაემატა useRef
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, BackHandler } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenWrapper from '../../components/ScreenWrapper';
import CartoonButton from '../../components/CartoonButton';
import RoomService from '../../services/RoomService';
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

  // 🚨 State-ის მაგივრად ვიყენებთ Ref-ს, რომ თავიდან ავიცილოთ უსასრულო ციკლი
  const hasProcessedResult = useRef(false);
  const fallbackTimerRef = useRef(null);
  const latestResultRef = useRef(null); // ბოლო snapshot-ის { gameMode, sortedPlayers }
  const isExitingRef = useRef(false);   // 🚪 BACK TO MENU დაჭერილია — listener-ის ნავიგაცია ითიშება

  // 💰 Setup Interstitial Ad
  const { showInterstitialAd } = useInterstitialAd();

  // 🆔 ოთახში ჩემი იდენტობა push-key-ა (lobby ინახავს 'currentUserId'-ში).
  // UserService.getUserId() სულ სხვა (მოწყობილობის) ID-ა — მოთამაშეების id-ს ვერასდროს
  // დაემთხვეოდა, რის გამოც isWinner ყოველთვის false იყო და give-up-მა შეიძლებოდა
  // საკუთარ თავს მიაკუთვნოს მოგება.
  const [myPlayerId, setMyPlayerId] = useState(null);
  const myPlayerIdRef = useRef(null);

  // 🏁 შედეგის საბოლოო დამუშავება (rank) — მხოლოდ ერთხელ
  const processFinalResult = () => {
    if (hasProcessedResult.current || !latestResultRef.current) return;
    hasProcessedResult.current = true;
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    const { gameMode, sortedPlayers } = latestResultRef.current;
    if (gameMode && gameMode.startsWith('online')) {
      handleRankUpdate(sortedPlayers);
    }
  };

  useEffect(() => {
    let unsubscribe = null;
    let cancelled = false;

    const init = async () => {
      const roomPlayerId = await AsyncStorage.getItem('currentUserId');
      if (cancelled) return;
      myPlayerIdRef.current = roomPlayerId;
      setMyPlayerId(roomPlayerId);

      // 🎧 LISTEN FOR UPDATES (Real-time Tie Resolution & Rematch)
      unsubscribe = RoomService.listenToRoom(id, (data) => {
      if (data) {
        // 🚨 REMATCH TRIGGERED? -> Go to Lobby
        // (თუ უკვე გასვლის პროცესში ვართ, ეს ნავიგაცია აღარ გვჭირდება —
        // თორემ exit-ის ad-სა და lobby-ს replace-ები ერთმანეთს დაეჯახებოდა)
        if (data.status === 'waiting') {
            if (!isExitingRef.current) {
                router.replace(`/lobby/${id}`);
            }
            return;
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
        latestResultRef.current = { gameMode: data.gameMode, sortedPlayers };

        // 🏁 rank ითვლება მხოლოდ მაშინ, როცა ყველა მოთამაშე დაასრულებს —
        // თორემ ადრე დამსრულებელი მოწინააღმდეგის საბოლოო ქულას ვერ ხედავდა და
        // ორივე კლიენტი საკუთარ თავს გამარჯვებულად თვლიდა (ორივეს +25).
        const isOnlineMode = data.gameMode && data.gameMode.startsWith('online');
        const everyoneFinished = playersArray.length > 0 && playersArray.every(p => p.finished);

        if (!hasProcessedResult.current) {
          if (!isOnlineMode || everyoneFinished) {
            processFinalResult();
          } else if (!fallbackTimerRef.current) {
            // ⏳ fallback: მოწინააღმდეგე გაითიშა და finished ვერასდროს დადგება —
            // 12 წამში ბოლო ცნობილი მდგომარეობით ვასრულებთ
            fallbackTimerRef.current = setTimeout(processFinalResult, 12000);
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
  }, [id]);

  const handleRankUpdate = async (sortedPlayers) => {
     try {
        // 🆔 ჩემი მოთამაშე id-ით და არა სახელით — default სახელები (Player42) მეორდება
        // და კოლიზიისას rank არასწორ მოთამაშეს ეწერებოდა
        const myPlayer = sortedPlayers.find(p => p.id === myPlayerIdRef.current);
        const points = myPlayer ? (myPlayer.rankChange || 0) : 0;
        if (points !== 0) {
            await RankService.updateRank(await UserService.getUserId(), points);
        }
     } catch(e) { console.warn("Rank update error:", e); }
  };

  const handleExit = () => {
    isExitingRef.current = true;
    // ↩️ ჩვენი დაკიდებული რევანშ-მოთხოვნა გაუქმდეს — მოწინააღმდეგემ მკვდარი CHALLENGE არ მიიღოს
    if (roomData?.rematchStatus === 'requested' && roomData?.rematchRequester === myPlayerIdRef.current) {
        RoomService.cancelRematch(id);
    }
    // 🚪 მოწინააღმდეგემ იცოდეს, რომ წავედით — რევანშს ტყუილად აღარ დაელოდება
    if (myPlayerIdRef.current) {
        RoomService.markPlayerLeft(id, myPlayerIdRef.current);
    }
    // 🚨 ნავიგაცია რეკლამის დახურვისას (ან მაშინვე, თუ რეკლამა არ არის) —
    // ძველი 300ms setTimeout რეკლამას ეკრანს აცლიდა
    showInterstitialAd(() => {
        router.replace('/');
    });
  };

  // ↩️ რევანშის მოთხოვნის გაუქმება — ლოდინის ბარათიდან გამოსასვლელად
  const handleCancelRematch = async () => {
      await RoomService.cancelRematch(id);
  };

  // 🔄 ერთი და იგივე მოქმედება TieBreaker-ის rematch-ისთვისაც და Revenge-ის accept-ისთვისაც
  const handleRematch = async () => {
      await RoomService.resetRoom(id);
  };

  // ⚔️ REVENGE SYSTEM HANDLERS
  const handleRequestRematch = async () => {
      // ოთახის player id — RevengeSection ამას ადარებს currentUserId prop-ს
      await RoomService.requestRematch(id, myPlayerIdRef.current);
  };

  const handleDeclineRematch = async () => {
      await RoomService.declineRematch(id);
  };

  const handleGiveUp = async () => {
      // 🆔 ოთახის player id-ით — მოწყობილობის ID არცერთ p.id-ს არ ემთხვეოდა და
      // "give up"-ს შეეძლო მოგება საკუთარი თავისთვის მიეკუთვნებინა.
      // 3+ მოთამაშიან ფრეზე მოგება ყველაზე მაღალქულიან მოწინააღმდეგეს გადაეცემა.
      const opponent = calculatedPlayers
          .filter(p => p.id !== myPlayerIdRef.current)
          .sort((a, b) => (b.score || 0) - (a.score || 0))[0];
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
  const isTie = !roomData.tieResolution && (roomData.isTie || (calculatedPlayers.length >= 2 && calculatedPlayers[0].score === calculatedPlayers[1].score && !isBillSplit));
  const isOnline = roomData.gameMode.startsWith('online');
  const isParty = roomData.gameMode === 'party';
  const isWinner = calculatedPlayers.length > 0 && calculatedPlayers[0].id === myPlayerId;

  return (
    <ScreenWrapper style={styles.container} variant={isBillSplit ? 'bill_split' : 'home'}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        <Text style={styles.title}>
          {isBillSplit ? "PAYMENT DUE!" : (isTie ? "IT'S A DRAW!" : "GAME OVER")}
        </Text>

        {isBillSplit && (
          <BillReceipt calculatedPlayers={calculatedPlayers} totalBill={roomData.totalBill} />
        )}
        
        {!isBillSplit && (
            <RankedResultsTable 
                calculatedPlayers={calculatedPlayers} 
                gameMode={roomData.gameMode} 
                isTie={isTie} 
            />
        )}

        {/* 🏷️ duel → წაგებულის სასჯელი; party → გამარჯვებულის ტიტული (აქამდე party-ში საერთოდ არ ჩანდა) */}
        {!isTie && !isBillSplit && roomData.customStake && (roomData.gameMode === 'duel' || isParty) && (
            <View style={styles.stakeCard}>
                {isParty ? (
                    <>
                        <Text style={[styles.stakeTitle, { color: '#4CD964' }]}>WINNER'S TITLE</Text>
                        <Text style={styles.stakeText}>
                            <Text style={{fontWeight: '900', color: '#4CD964'}}>
                                {calculatedPlayers[0]?.name}
                            </Text>
                            {' '}IS:
                        </Text>
                    </>
                ) : (
                    <>
                        <Text style={styles.stakeTitle}>PUNISHMENT</Text>
                        <Text style={styles.stakeText}>
                            <Text style={{fontWeight: '900', color: '#FF6B6B'}}>
                                {calculatedPlayers[calculatedPlayers.length - 1]?.name}
                            </Text>
                            {' '}HAS TO:
                        </Text>
                    </>
                )}
                <Text style={styles.stakeValue}>"{roomData.customStake}"</Text>
            </View>
        )}
        
        {isTie && !isOnline && (
            <TieBreakerSection onRematch={handleRematch} onGiveUp={handleGiveUp} />
        )}

        {!isTie && !isBillSplit && (roomData.gameMode.includes('duel')) && (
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

        {/* 🚪 გასასვლელი ყოველთვის ჩანს — რევანშის ლოდინშიც (აქამდე ეკრანზე გაჭედვა შეიძლებოდა) */}
        {(!isTie || isOnline) && (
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
  stakeTitle: { fontFamily: 'TitanOne_400Regular', fontSize: 18, color: '#FF6B6B', marginBottom: 10 },
  stakeText: { fontSize: 16, color: '#333', fontWeight: '600', marginBottom: 5, textAlign: 'center' },
  stakeValue: { fontFamily: 'TitanOne_400Regular', fontSize: 24, color: '#333', textAlign: 'center', marginTop: 5 },
});