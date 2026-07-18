import React, { useEffect, useState, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, BackHandler } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import ScreenWrapper from '../../components/ScreenWrapper';
import RoomService from '../../services/RoomService';
import SoundService from '../../services/SoundService';
import { useInterstitialAd } from '../../hooks/useInterstitialAd';
import { UserService } from '../../services/UserService';
import { useAlert } from '../../context/AlertContext';
import { COLORS, TIMINGS } from '../../constants/theme';
import { t } from '../../utils/i18n';

// 🧩 COMPONENTS
import VSScreen from '../../components/game/VSScreen';

export default function GameScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { showAlert } = useAlert();
  const { showInterstitialAd } = useInterstitialAd();

  const [countdown, setCountdown] = useState(3);
  const [isCountingDown, setIsCountingDown] = useState(true);
  const [timeLeft, setTimeLeft] = useState(TIMINGS.GAME_DURATION_S);
  const [myScore, setMyScore] = useState(0);
  const [playerId, setPlayerId] = useState(null);
  const [incomingReactionKey, setIncomingReactionKey] = useState(null);
  const [isMuted, setIsMuted] = useState(!SoundService.soundEnabled);

  const [players, setPlayers] = useState([]); // 👥 VS ეკრანისთვის

  // 🛡️ Refs — endGame თაიმერის render-0 closure-იდან იძახება, state იქ გაყინული იქნებოდა
  const timerRef = useRef(null);
  const gameModeRef = useRef(null);
  const flushTimerRef = useRef(null);
  const myScoreRef = useRef(0);
  const playersRef = useRef([]);
  const playerIdRef = useRef(null);
  const isGameActiveRef = useRef(false);
  const hasEndedRef = useRef(false);
  const pendingTapsRef = useRef(0);    // ჯერ გაუგზავნელი tap-ები (batch sync)
  const lastReactionsRef = useRef({}); // ბოლოს ნანახი რეაქცია თითო მოთამაშეზე
  const isMountedRef = useRef(true);

  const REACTION_CONFIG = useMemo(() => ({
    snail: { text: t('game.reactionTooSlow'), image: require('../../assets/images/reactions/snail_reaction.png') },
    laugh: { text: t('game.reactionHaha'), image: require('../../assets/images/reactions/laugh_reaction.png') }
  }), []);

  // 🛑 side effect-ები setState updater-ის გარეთაა — updater-ები pure უნდა იყოს
  function runCountdownSequence() {
    if (timerRef.current) clearInterval(timerRef.current);
    let current = 3;
    setCountdown(current);
    timerRef.current = setInterval(() => {
      if (current > 1) {
        SoundService.play('tick');
        current -= 1;
        setCountdown(current);
      } else if (current === 1) {
        // GO!-ს სრული ბიჯი ეძლევა ეკრანზე — აქამდე იმავე commit-ში ქრებოდა და არასდროს ჩანდა
        current = 0;
        setCountdown('GO!');
        SoundService.stop('tick'); // tick გრძელია — თამაშში რომ არ გადმოჰყვეს
        SoundService.play('go');
        SoundService.vibrate('medium');
      } else {
        clearInterval(timerRef.current);
        setIsCountingDown(false);
        isGameActiveRef.current = true;
        startGameTimer();
      }
    }, TIMINGS.COUNTDOWN_STEP_MS);
  }

  function startGameTimer() {
    if (timerRef.current) clearInterval(timerRef.current);
    // ⏱️ ქულების batch-გაგზავნა — ტრანზაქცია ყოველ tap-ზე ძვირი იყო
    if (flushTimerRef.current) clearInterval(flushTimerRef.current);
    flushTimerRef.current = setInterval(flushPendingTaps, TIMINGS.TAP_FLUSH_MS);

    let remaining = TIMINGS.GAME_DURATION_S;
    setTimeLeft(remaining);
    timerRef.current = setInterval(() => {
      remaining -= 1;
      setTimeLeft(Math.max(remaining, 0));
      if (remaining <= 0) {
        clearInterval(timerRef.current);
        endGame();
      }
    }, 1000);
  }

  async function flushPendingTaps() {
    const unsent = pendingTapsRef.current;
    if (unsent > 0 && playerIdRef.current) {
      pendingTapsRef.current = 0;
      try {
        await RoomService.incrementScoreBy(id, playerIdRef.current, unsent);
      } catch {
        // ჩავარდნისას ვაბრუნებთ, რომ ქულა არ დაიკარგოს — შემდეგი ცდა თავიდან გააგზავნის
        pendingTapsRef.current += unsent;
      }
    }
  }

  async function endGame() {
    if (hasEndedRef.current) return; // 🛡️ ორმაგი გამოძახების დაცვა
    hasEndedRef.current = true;
    isGameActiveRef.current = false;
    if (flushTimerRef.current) clearInterval(flushTimerRef.current);

    // 1️⃣ საბოლოო ქულის სრულად ატვირთვა (ერთი ხელახალი ცდით) + "დავამთავრე" ნიშანი
    const finalScore = myScoreRef.current;
    await flushPendingTaps();
    if (pendingTapsRef.current > 0) await flushPendingTaps();
    try {
      await RoomService.markPlayerFinished(id, playerIdRef.current);
    } catch (error) {
      console.warn('markPlayerFinished failed:', error);
    }

    // 2️⃣ შედეგი ref-ებიდან — state აქ stale closure-ში ცარიელი იქნებოდა
    const opponentScores = playersRef.current
      .filter(p => p.id !== playerIdRef.current)
      .map(p => p.score || 0);

    const isWinner = opponentScores.length === 0 || finalScore > Math.max(...opponentScores);

    SoundService.play(isWinner ? 'win' : 'lose');
    await UserService.updateStats(finalScore, isWinner, gameModeRef.current);

    // 3️⃣ ნავიგაცია რეკლამის დახურვისას (ან მაშინვე, თუ რეკლამა არ არის)
    showInterstitialAd(() => {
      if (isMountedRef.current) {
        router.replace(`/results/${id}`);
      }
    });
  }

  // 🚨 ეფექტი 1: ეშვება მხოლოდ ერთხელ (ინიციალიზაცია + უკუთვლა)
  useEffect(() => {
    SoundService.init().then(() => setIsMuted(!SoundService.soundEnabled));

    const initGame = async () => {
      // 🆔 v2 სქემა: ოთახში player-ის გასაღები = auth uid = getUserId()
      const uid = await UserService.getUserId();
      if (!uid) {
        showAlert(t('common.error'), t('game.playerIdMissing'), [
          { text: t('common.ok'), onPress: () => router.replace('/') }
        ]);
        return;
      }
      playerIdRef.current = uid;
      setPlayerId(uid);
      // 🧹 საკუთარი მდგომარეობის განულება (rematch-ის შემდეგ ძველი ქულა რომ არ დარჩეს) —
      // მკაცრი წესებით თითოეული მხოლოდ საკუთარ node-ს ასუფთავებს
      RoomService.resetOwnState(id, uid);
      runCountdownSequence();
    };
    initGame();

    // 🔙 BACK BUTTON HANDLER
    const backAction = () => {
      showAlert(t('game.exitTitle'), t('game.exitMsg'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('game.exitConfirm'), onPress: () => {
          // 🏳️ დანებება: finished+left ეწერება, რომ მოწინააღმდეგის results მაშინვე
          // დასრულდეს და "Opponent left"-იც დაინახოს
          if (playerIdRef.current) {
            RoomService.markPlayerFinished(id, playerIdRef.current).catch(() => {});
            RoomService.markPlayerLeft(id, playerIdRef.current);
          }
          router.replace('/');
        } }
      ]);
      return true;
    };
    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);

    return () => {
      isMountedRef.current = false;
      backHandler.remove();
      if (timerRef.current) clearInterval(timerRef.current);
      if (flushTimerRef.current) clearInterval(flushTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only: თაიმერების გაორმაგებას ვერიდებით
  }, []); // <--- 🛑 ცარიელი მასივი! ორმაგი თაიმერისგან გვიცავს

  // 🚨 ეფექტი 2: ოთახის მოსმენა + თამაშის presence
  useEffect(() => {
    if (!playerId) return;

    // 🔌 გათიშვაზე სერვერი finished+left-ს დაწერს — მოწინააღმდეგე ლოდინში არ გაიჭედება
    const cancelGamePresence = RoomService.registerGamePresence(id, playerId);

    const unsubscribe = RoomService.listenToRoom(id, (data) => {
        if (data && data.gameMode) {
            gameModeRef.current = data.gameMode;
        }
        if (data && data.players) {
            // roster-ის ცვლილება (რაოდენობა) ყოველთვის აისახება — თორემ ნელი ქსელით
            // პირველი snapshot რომ GO!-ს შემდეგ მოვიდეს, emoji-ღილაკები საერთოდ არ გამოჩნდებოდა
            const rosterChanged = data.players.length !== playersRef.current.length;
            playersRef.current = data.players;
            // 🚀 აქტიური თამაშისას state-ს არ ვაახლებთ — ყოველი remote tap მთელ ეკრანს არ არენდერებს
            if (!isGameActiveRef.current || rosterChanged) {
                setPlayers(data.players);
            }
            // რეაქციები — მხოლოდ ახალზე, რომ score-ის განახლებები არ სპამობდეს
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

  // ემოჯის ავტო-გაქრობა
  useEffect(() => {
    if (incomingReactionKey) {
        SoundService.play('tap');
        SoundService.vibrate('warning');
        const timer = setTimeout(() => setIncomingReactionKey(null), TIMINGS.REACTION_CLEAR_MS);
        return () => clearTimeout(timer);
    }
  }, [incomingReactionKey]);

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
                <TouchableOpacity
                  onPress={toggleMute}
                  style={styles.muteButton}
                  accessibilityRole="button"
                  accessibilityLabel={t('game.a11yMute')}
                >
                    <Ionicons name={isMuted ? 'volume-mute' : 'volume-high'} size={24} color={COLORS.white} />
                </TouchableOpacity>

                <Text style={styles.timerLabel}>{t('game.timeLeft')}</Text>
                <Text style={[styles.timer, { color: timeLeft < 4 ? COLORS.red : COLORS.white }]}>
                {timeLeft}
                </Text>
            </View>

            <View style={styles.gameArea}>
                <View style={styles.tapContainer}>
                    {currentReactionData && (
                        <View style={styles.messageBubble}>
                            <Image source={currentReactionData.image} style={styles.bubbleImage} resizeMode="contain" />
                            <Text style={styles.messageText}>{currentReactionData.text}</Text>
                            <View style={styles.bubbleArrow} />
                        </View>
                    )}

                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={handleTap}
                      style={styles.tapButton}
                      accessibilityRole="button"
                      accessibilityLabel={t('game.a11yTapButton')}
                    >
                        <View style={styles.tapButtonInner}>
                            <Text style={styles.tapText}>{t('game.tap')}</Text>
                        </View>
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.footer}>
                <Text style={styles.scoreLabel}>{t('game.score')}</Text>
                <Text style={styles.score}>{myScore}</Text>

                {isMultiplayer && (
                    <>
                        <TouchableOpacity
                          style={[styles.emojiBtn, styles.emojiLeft]}
                          onPress={() => sendEmoji('snail')}
                          accessibilityRole="button"
                          accessibilityLabel={t('game.a11ySendSnail')}
                        >
                            <Image source={REACTION_CONFIG.snail.image} style={styles.emojiBtnImage} resizeMode="contain" />
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.emojiBtn, styles.emojiRight]}
                          onPress={() => sendEmoji('laugh')}
                          accessibilityRole="button"
                          accessibilityLabel={t('game.a11ySendLaugh')}
                        >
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
  muteButton: { position: 'absolute', left: 0, top: 0, padding: 10, backgroundColor: COLORS.overlayDark, borderRadius: 20 },
  timerLabel: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
  timer: { fontSize: 80, fontWeight: '900', color: COLORS.white },
  gameArea: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  tapContainer: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  tapButton: { width: 260, height: 260, backgroundColor: COLORS.gold, borderRadius: 130, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, elevation: 10, zIndex: 1 },
  tapButtonInner: { width: 230, height: 230, borderRadius: 115, borderWidth: 5, borderColor: COLORS.white, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFC800' },
  tapText: { fontSize: 50, fontWeight: '900', color: COLORS.white, fontStyle: 'italic' },

  messageBubble: { position: 'absolute', top: -90, alignSelf: 'center', backgroundColor: COLORS.white, paddingVertical: 10, paddingHorizontal: 15, borderRadius: 20, zIndex: 99, shadowColor: '#000', shadowOffset: { width: 2, height: 2 }, shadowOpacity: 0.3, maxWidth: 220, flexDirection: 'row', alignItems: 'center', gap: 10 },
  bubbleImage: { width: 40, height: 40 },
  messageText: { color: COLORS.text, fontWeight: 'bold', fontSize: 16, flexShrink: 1 },
  bubbleArrow: { position: 'absolute', bottom: -10, alignSelf: 'center', width: 0, height: 0, borderLeftWidth: 10, borderLeftColor: 'transparent', borderRightWidth: 10, borderRightColor: 'transparent', borderTopWidth: 10, borderTopColor: COLORS.white },

  footer: { alignItems: 'center', marginBottom: 20, position: 'relative', width: '100%' },
  scoreLabel: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },
  score: { fontSize: 50, fontWeight: '900', color: COLORS.white },
  emojiBtn: { position: 'absolute', bottom: 10, backgroundColor: COLORS.white, width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.2, elevation: 5, padding: 10 },
  emojiLeft: { left: 0 },
  emojiRight: { right: 0 },
  emojiBtnImage: { width: '100%', height: '100%' },
});
