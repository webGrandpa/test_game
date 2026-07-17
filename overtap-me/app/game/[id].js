import React, { useEffect, useState, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Image, BackHandler } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import ScreenWrapper from '../../components/ScreenWrapper';
import RoomService from '../../services/RoomService';
import SoundService from '../../services/SoundService';
import { useInterstitialAd } from '../../hooks/useInterstitialAd';
import { UserService } from '../../services/UserService';
import { useAlert } from '../../context/AlertContext';

// 🧩 COMPONENTS
import VSScreen from '../../components/game/VSScreen';

export default function GameScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { showAlert } = useAlert();
  const { showInterstitialAd } = useInterstitialAd();

  const [countdown, setCountdown] = useState(3);
  const [isCountingDown, setIsCountingDown] = useState(true);
  const [timeLeft, setTimeLeft] = useState(10);
  const [myScore, setMyScore] = useState(0);
  const [playerId, setPlayerId] = useState(null);
  const [incomingReactionKey, setIncomingReactionKey] = useState(null); 
  const [isMuted, setIsMuted] = useState(!SoundService.soundEnabled);
  
  const [players, setPlayers] = useState([]); // 👥 Store Players for VS Screen

  // 🛡️ Refs for timer safety and Data tracking
  const timerRef = useRef(null);
  const gameModeRef = useRef(null);
  const flushTimerRef = useRef(null);
  // ⚠️ endGame თაიმერის render-0 closure-იდან იძახება — state იქ გაყინული (players=[], myScore=0)
  // დარჩებოდა, ამიტომ რეალურ მნიშვნელობებს ref-ებში ვინახავთ:
  const myScoreRef = useRef(0);
  const playersRef = useRef([]);
  const playerIdRef = useRef(null);
  const isGameActiveRef = useRef(false);
  const hasEndedRef = useRef(false);
  const pendingTapsRef = useRef(0);    // ჯერ გაუგზავნელი tap-ები (batch sync)
  const lastReactionsRef = useRef({}); // ბოლოს ნანახი რეაქცია თითო მოთამაშეზე
  const isMountedRef = useRef(true);

  const REACTION_CONFIG = useMemo(() => ({
    snail: { text: "Too Slow!", image: require('../../assets/images/reactions/snail_reaction.png') },
    laugh: { text: "Ha Ha Ha!", image: require('../../assets/images/reactions/laugh_reaction.png') }
  }), []);

  // 🚨 ეფექტი 1: ეშვება მხოლოდ ერთხელ (თაიმერის და ლოკალური ინიციალიზაციისთვის)
  useEffect(() => {
    SoundService.init();
    setIsMuted(!SoundService.soundEnabled);

    const initGame = async () => {
      const storedId = await AsyncStorage.getItem('currentUserId');
      if (!storedId) {
        Alert.alert("Error", "Player ID not found.");
        router.replace('/');
        return;
      }
      playerIdRef.current = storedId;
      setPlayerId(storedId);
      runCountdownSequence();
    };
    initGame();

    // 🔙 BACK BUTTON HANDLER
    const backAction = () => {
      showAlert("Exit Game?", "You will lose your progress!", [
        { text: "Cancel", style: "cancel" },
        { text: "YES, EXIT", onPress: () => {
          // 🏳️ დანებება: finished+left ეწერება, რომ მოწინააღმდეგის results მაშინვე
          // დასრულდეს და "Opponent left"-იც დაინახოს — ლოდინში აღარ გაიჭედოს
          if (playerIdRef.current) {
            RoomService.markPlayerFinished(id, playerIdRef.current).catch(() => {});
            RoomService.markPlayerLeft(id, playerIdRef.current);
          }
          router.replace('/');
        } }
      ]);
      return true;
    };
    const backHandler = BackHandler.addEventListener("hardwareBackPress", backAction);

    return () => {
      isMountedRef.current = false;
      backHandler.remove();
      if (timerRef.current) clearInterval(timerRef.current);
      if (flushTimerRef.current) clearInterval(flushTimerRef.current);
    };
  }, []); // <--- 🛑 ცარიელი მასივი! ეს გვიცავს ორმაგი თაიმერისგან!

  // 🚨 ეფექტი 2: ოთახის მოსმენა იწყება მხოლოდ მას მერე, რაც playerId გაირკვევა
  useEffect(() => {
    if (!playerId) return;

    // 🔌 თამაშისას გათიშვაზე (კრაში/ინტერნეტი) სერვერი finished+left-ს დაწერს —
    // მოწინააღმდეგე ლოდინში არ გაიჭედება. მოთამაშეს არ ვშლით, რომ ცხრილი არ დაინგრეს.
    const cancelGamePresence = RoomService.registerGamePresence(id, playerId);

    const unsubscribe = RoomService.listenToRoom(id, (data) => {
        if (data && data.gameMode) {
            gameModeRef.current = data.gameMode;
        }
        if (data && data.players) {
            playersRef.current = data.players;
            // 🚀 აქტიური თამაშისას state-ს არ ვაახლებთ — მოწინააღმდეგის ქულა ეკრანზე ისედაც არ ჩანს,
            // ეს კი ყოველი remote tap-ის snapshot-ზე მთელი ეკრანის re-render-ს გვაშორებს
            if (!isGameActiveRef.current) {
                setPlayers(data.players);
            }
            // Check Reactions — მხოლოდ ახალ რეაქციაზე, რომ score-ის ყოველი განახლება არ სპამობდეს
            data.players.forEach(p => {
                if (p.id !== playerId) {
                    const prev = lastReactionsRef.current[p.id] || '';
                    if (p.reaction && p.reaction !== prev) {
                        setIncomingReactionKey(p.reaction);
                    }
                    lastReactionsRef.current[p.id] = p.reaction || '';
                }
            });
        }
    });

    return () => {
      unsubscribe();
      cancelGamePresence();
    };
  }, [playerId, id]);

  // Clear emoji automatically
  useEffect(() => {
    if (incomingReactionKey) {
        SoundService.play('tap'); 
        SoundService.vibrate('warning');
        const timer = setTimeout(() => setIncomingReactionKey(null), 2500); 
        return () => clearTimeout(timer);
    }
  }, [incomingReactionKey]);

  // 🛑 side effect-ები setState updater-ის გარეთაა — updater-ები pure უნდა იყოს
  // (StrictMode-ში ორჯერ ეშვება და ხმები/endGame გაორმაგდებოდა)
  const runCountdownSequence = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    let current = 3;
    setCountdown(current);
    timerRef.current = setInterval(() => {
      if (current > 1) {
        SoundService.play('tick');
        current -= 1;
        setCountdown(current);
      } else {
        clearInterval(timerRef.current);
        setCountdown("GO!");
        setIsCountingDown(false);
        isGameActiveRef.current = true;
        SoundService.stop('tick'); // tick.mp3 3წმ-იანია — თამაშში რომ არ გადმოჰყვეს
        SoundService.play('go');
        SoundService.vibrate('medium');
        startGameTimer();
      }
    }, 1200);
  };

  const startGameTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    // ⏱️ ქულების batch-გაგზავნა ყოველ 500ms-ში — RTDB ტრანზაქცია ყოველ ცალკეულ tap-ზე
    // (წამში 5-10-ჯერ) ქსელსაც ტვირთავდა და მთელ ეკრანსაც არენდერებდა
    if (flushTimerRef.current) clearInterval(flushTimerRef.current);
    flushTimerRef.current = setInterval(flushPendingTaps, 500);

    let remaining = 10;
    setTimeLeft(remaining);
    timerRef.current = setInterval(() => {
      remaining -= 1;
      setTimeLeft(Math.max(remaining, 0));
      if (remaining <= 0) {
        clearInterval(timerRef.current);
        endGame();
      }
    }, 1000);
  };

  const flushPendingTaps = async () => {
    const unsent = pendingTapsRef.current;
    if (unsent > 0 && playerIdRef.current) {
      pendingTapsRef.current = 0;
      try {
        await RoomService.incrementScoreBy(id, playerIdRef.current, unsent);
      } catch (error) {
        // ჩავარდნისას ვაბრუნებთ, რომ ქულა არ დაიკარგოს — შემდეგი ცდა თავიდან გააგზავნის
        pendingTapsRef.current += unsent;
      }
    }
  };

  const endGame = async () => {
    if (hasEndedRef.current) return; // 🛡️ ორმაგი გამოძახების დაცვა
    hasEndedRef.current = true;
    isGameActiveRef.current = false;
    if (flushTimerRef.current) clearInterval(flushTimerRef.current);

    // 1️⃣ საბოლოო ქულის სრულად ატვირთვა (ერთი ხელახალი ცდით) + "დავამთავრე" ნიშანი —
    //    results ეკრანი rank-ს მხოლოდ მაშინ ითვლის, როცა ყველა დაასრულებს
    const finalScore = myScoreRef.current;
    await flushPendingTaps();
    if (pendingTapsRef.current > 0) await flushPendingTaps();
    try {
      await RoomService.markPlayerFinished(id, playerIdRef.current);
    } catch (error) {
      console.warn('markPlayerFinished failed:', error);
    }

    // 2️⃣ შედეგი ref-ებიდან — state აქ stale closure-ში players=[] და myScore=0 იქნებოდა,
    //    რის გამოც ყველა თამაში "მოგებულად" ითვლებოდა და სტატისტიკაში 0 ქულა იწერებოდა
    const opponentScores = playersRef.current
      .filter(p => p.id !== playerIdRef.current)
      .map(p => p.score || 0);

    let isWinner = false;
    if (opponentScores.length === 0) {
        isWinner = true;
    } else {
        isWinner = finalScore > Math.max(...opponentScores);
    }

    if (isWinner) {
        SoundService.play('win');
    } else {
        SoundService.play('lose');
    }

    await UserService.updateStats(finalScore, isWinner, gameModeRef.current);

    // 3️⃣ ნავიგაცია რეკლამის დახურვისას (ან მაშინვე, თუ რეკლამა არ არის) —
    //    ძველი ფიქსირებული setTimeout რეკლამას ეკრანს აცლიდა და unmount-ის მერეც ისროდა
    showInterstitialAd(() => {
      if (isMountedRef.current) {
        router.replace(`/results/${id}`);
      }
    });
  };

  const handleTap = () => {
    if (!isGameActiveRef.current || !playerIdRef.current) return;
    myScoreRef.current += 1;
    setMyScore(myScoreRef.current);
    pendingTapsRef.current += 1; // flushPendingTaps გააგზავნის batch-ად
    SoundService.play('tap');
    SoundService.vibrate('light');
  };

  const sendEmoji = (reactionKey) => {
    if (!isGameActiveRef.current) return;
    RoomService.sendReaction(id, playerId, reactionKey);
    SoundService.vibrate('light');
  };

  const toggleMute = async () => {
     const newState = await SoundService.toggleSound();
     setIsMuted(!newState);
  };

  const currentReactionData = incomingReactionKey ? REACTION_CONFIG[incomingReactionKey] : null;
  const isMultiplayer = players.length > 1;

  return (
    <ScreenWrapper style={styles.container}>
      {isCountingDown ? (
          <VSScreen players={players} playerId={playerId} countdown={countdown} />
      ) : (
          <>
            <View style={styles.header}>
                <TouchableOpacity onPress={toggleMute} style={styles.muteButton}>
                    <Ionicons name={isMuted ? "volume-mute" : "volume-high"} size={24} color="white" />
                </TouchableOpacity>

                <Text style={styles.timerLabel}>TIME LEFT</Text>
                <Text style={[styles.timer, { color: timeLeft < 4 ? '#FF6B6B' : 'white' }]}>
                {timeLeft}
                </Text>
            </View>

            <View style={styles.gameArea}>
                <View style={styles.tapContainer}>
                    {/* 🚨 ემოჯის ბუშტი გადატანილია აქ, ღილაკის თავზე */}
                    {currentReactionData && (
                        <View style={styles.messageBubble}>
                            <Image source={currentReactionData.image} style={styles.bubbleImage} resizeMode="contain" />
                            <Text style={styles.messageText}>{currentReactionData.text}</Text>
                            <View style={styles.bubbleArrow} />
                        </View>
                    )}

                    <TouchableOpacity activeOpacity={0.8} onPress={handleTap} style={styles.tapButton}>
                        <View style={styles.tapButtonInner}>
                            <Text style={styles.tapText}>TAP!</Text>
                        </View>
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.footer}>
                <Text style={styles.scoreLabel}>SCORE</Text>
                <Text style={styles.score}>{myScore}</Text>

                {isMultiplayer && (
                    <>
                        <TouchableOpacity style={[styles.emojiBtn, styles.emojiLeft]} onPress={() => sendEmoji("snail")}>
                            <Image source={REACTION_CONFIG.snail.image} style={styles.emojiBtnImage} resizeMode="contain" />
                        </TouchableOpacity>

                        <TouchableOpacity style={[styles.emojiBtn, styles.emojiRight]} onPress={() => sendEmoji("laugh")}>
                            <Image source={REACTION_CONFIG.laugh.image} style={styles.emojiBtnImage} resizeMode="contain" />
                        </TouchableOpacity>
                    </>
                )}
            </View>
          </>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  header: { alignItems: 'center', marginTop: 20, height: 100, width: '100%', position: 'relative' },
  muteButton: { position: 'absolute', left: 0, top: 0, padding: 10, backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 20 },
  timerLabel: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  timer: { fontSize: 80, fontWeight: '900', color: 'white' },
  gameArea: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  tapContainer: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  tapButton: { width: 260, height: 260, backgroundColor: '#FFD700', borderRadius: 130, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, elevation: 10, zIndex: 1 },
  tapButtonInner: { width: 230, height: 230, borderRadius: 115, borderWidth: 5, borderColor: '#FFF', justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFC800' },
  tapText: { fontSize: 50, fontWeight: '900', color: 'white', fontStyle: 'italic' },
  
  // 🚨 გასწორებული ემოჯის სტილები
  messageBubble: { position: 'absolute', top: -90, alignSelf: 'center', backgroundColor: 'white', paddingVertical: 10, paddingHorizontal: 15, borderRadius: 20, zIndex: 99, shadowColor: '#000', shadowOffset: {width:2, height:2}, shadowOpacity:0.3, maxWidth: 220, flexDirection: 'row', alignItems: 'center', gap: 10 },
  bubbleImage: { width: 40, height: 40 },
  messageText: { color: '#333', fontWeight: 'bold', fontSize: 16, flexShrink: 1 },
  bubbleArrow: { position: 'absolute', bottom: -10, alignSelf: 'center', width: 0, height: 0, borderLeftWidth: 10, borderLeftColor: 'transparent', borderRightWidth: 10, borderRightColor: 'transparent', borderTopWidth: 10, borderTopColor: 'white' },
  
  footer: { alignItems: 'center', marginBottom: 20, position: 'relative', width: '100%' },
  scoreLabel: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  score: { fontSize: 50, fontWeight: '900', color: 'white' },
  emojiBtn: { position: 'absolute', bottom: 10, backgroundColor: 'white', width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.2, elevation: 5, padding: 10 },
  emojiLeft: { left: 0 },
  emojiRight: { right: 0 },
  emojiBtnImage: { width: '100%', height: '100%' },
});