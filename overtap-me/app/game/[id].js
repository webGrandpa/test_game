import React, { useEffect, useState, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenWrapper from '../../components/ScreenWrapper';
import RoomService from '../../services/RoomService';
import SoundService from '../../services/SoundService';
import { useInterstitialAd } from '../../hooks/useInterstitialAd';
import { UserService } from '../../services/UserService';
import CartoonIcon from '../../components/CartoonIcon'; // 👈 Import Icon

export default function GameScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { showInterstitialAd } = useInterstitialAd();

  const [countdown, setCountdown] = useState(3);
  const [isCountingDown, setIsCountingDown] = useState(true);
  const [timeLeft, setTimeLeft] = useState(10); 
  const [myScore, setMyScore] = useState(0);
  const [playerId, setPlayerId] = useState(null);
  const [isGameActive, setIsGameActive] = useState(false);
  const [incomingReactionKey, setIncomingReactionKey] = useState(null); 
  
  const [players, setPlayers] = useState([]); // 👥 Store Players for VS Screen

  // 🛡️ Refs for timer safety and Data tracking
  const timerRef = useRef(null);
  const gameModeRef = useRef(null); 

  const REACTION_CONFIG = useMemo(() => ({
    snail: { text: "Too Slow!", image: require('../../assets/images/reactions/snail_reaction.png') },
    laugh: { text: "Ha Ha Ha!", image: require('../../assets/images/reactions/laugh_reaction.png') }
  }), []);

  useEffect(() => {
    SoundService.init();

    const initGame = async () => {
      const storedId = await AsyncStorage.getItem('currentUserId');
      if (!storedId) {
        Alert.alert("Error", "Player ID not found.");
        router.replace('/');
        return;
      }
      setPlayerId(storedId);
      runCountdownSequence();
    };
    initGame();

    // LISTEN TO ROOM
    const unsubscribe = RoomService.listenToRoom(id, (data) => {
        if (!playerId) return; 

        // 1. Capture Game Mode
        if (data && data.gameMode) {
            gameModeRef.current = data.gameMode;
        }

        // 2. Capture Players (For VS Screen)
        if (data && data.players) {
            setPlayers(data.players); 
            
            // Check Reactions
            data.players.forEach(p => {
                if (p.reaction && p.id !== playerId) {
                    setIncomingReactionKey(p.reaction); 
                }
            });
        }
    });

    return () => {
      unsubscribe();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [playerId]); 

  // Clear emoji automatically
  useEffect(() => {
    if (incomingReactionKey) {
        SoundService.play('tap'); 
        SoundService.vibrate('warning');
        const timer = setTimeout(() => setIncomingReactionKey(null), 2500); 
        return () => clearTimeout(timer);
    }
  }, [incomingReactionKey]);

  const runCountdownSequence = () => {
    // Standard Countdown
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev > 1) {
             SoundService.play('tick');
        }
        if (prev === 1) {
          clearInterval(timerRef.current);
          setIsCountingDown(false);
          setIsGameActive(true);
          startGameTimer();
          SoundService.play('go'); 
          SoundService.vibrate('medium'); 
          return "GO!";
        }
        return prev - 1;
      });
    }, 1200); // Slightly slower for dramatic effect
  };

  const startGameTimer = () => {
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          endGame(); 
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const endGame = async () => {
    setIsGameActive(false);
    await UserService.updateStats(myScore, false, gameModeRef.current);
    showInterstitialAd();
    setTimeout(() => {
      router.replace(`/results/${id}`);
    }, 1000);
  };

  const handleTap = () => {
    if (!isGameActive || !playerId) return;
    setMyScore(prev => prev + 1);
    RoomService.incrementScore(id, playerId);
    SoundService.play('tap');
    SoundService.vibrate('light');
  };

  const sendEmoji = (reactionKey) => {
    if (!isGameActive) return;
    RoomService.sendReaction(id, playerId, reactionKey);
    SoundService.vibrate('light'); 
  };

  const currentReactionData = incomingReactionKey ? REACTION_CONFIG[incomingReactionKey] : null;

  // ⚔️ VS SCREEN RENDERER
  const renderVSScreen = () => {
      // Find me and opponent
      const me = players.find(p => p.id === playerId);
      const opponent = players.find(p => p.id !== playerId); // In Duel, just take the first non-me

      if (!me) return null; // Loading...

      return (
          <View style={styles.vsContainer}>
              {/* TOP SECTION: PLAYERS & VS */}
              <View style={styles.vsMatchup}>
                {/* OPPONENT (Top) */}
                <View style={styles.vsPlayerTop}>
                    <CartoonIcon text={opponent ? opponent.name.charAt(0) : '?'} size={70} color="#FF6B6B" />
                    <Text style={styles.vsName}>{opponent ? opponent.name : "Waiting..."}</Text>
                    
                    {opponent && (
                        <View style={styles.vsStats}>
                            <Text style={styles.vsRank}>🏆 {opponent.rank || 500}</Text>
                            <Text style={styles.vsSub}>WIN RATE: {Math.round(((opponent.wins||0)/(opponent.gamesPlayed||1))*100)}%</Text>
                        </View>
                    )}
                </View>

                {/* VS BADGE (Compact) */}
                <View style={styles.vsBadge}>
                    <Text style={styles.vsText}>VS</Text>
                </View>

                {/* ME (Bottom) */}
                <View style={styles.vsPlayerBottom}>
                    <View style={styles.vsStats}>
                            <Text style={styles.vsRank}>🏆 {me.rank || 500}</Text>
                            <Text style={styles.vsSub}>YOU</Text>
                    </View>
                    <Text style={styles.vsName}>{me.name}</Text>
                    <CartoonIcon text={me.name.charAt(0)} size={70} color="#4FACFE" />
                </View>
              </View>
              
              {/* BOTTOM SECTION: COUNTDOWN */}
              <View style={styles.vsFooter}>
                   <Text style={styles.getReadyLabel}>GET READY!</Text>
                   <Text style={styles.countdownBig}>{countdown}</Text>
              </View>
          </View>
      );
  };

  return (
    <ScreenWrapper style={styles.container}>
      
      {/* 1. VS SCREEN (During Countdown) */}
      {isCountingDown ? (
          renderVSScreen() 
      ) : (
          /* 2. GAME AREA (After Countdown) */
          <>
            <View style={styles.header}>
                <Text style={styles.timerLabel}>TIME LEFT</Text>
                <Text style={[styles.timer, { color: timeLeft < 4 ? '#FF6B6B' : 'white' }]}>
                {timeLeft}
                </Text>
            </View>

            <View style={styles.gameArea}>
                {currentReactionData && (
                    <View style={styles.messageBubble}>
                        <Image source={currentReactionData.image} style={styles.bubbleImage} resizeMode="contain" />
                        <Text style={styles.messageText}>{currentReactionData.text}</Text>
                        <View style={styles.bubbleArrow} />
                    </View>
                )}

                <View style={styles.tapContainer}>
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

                <TouchableOpacity style={[styles.emojiBtn, styles.emojiLeft]} onPress={() => sendEmoji("snail")}>
                    <Image source={REACTION_CONFIG.snail.image} style={styles.emojiBtnImage} resizeMode="contain" />
                </TouchableOpacity>

                <TouchableOpacity style={[styles.emojiBtn, styles.emojiRight]} onPress={() => sendEmoji("laugh")}>
                    <Image source={REACTION_CONFIG.laugh.image} style={styles.emojiBtnImage} resizeMode="contain" />
                </TouchableOpacity>
            </View>
          </>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  header: { alignItems: 'center', marginTop: 20, height: 100 },
  timerLabel: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  timer: { fontSize: 80, fontWeight: '900', color: 'white' },
  gameArea: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  // VS Screen Styles
  vsContainer: { flex: 1, justifyContent: 'space-between', paddingVertical: 20 },
  vsMatchup: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 }, // Condensed Top
  
  vsPlayerTop: { alignItems: 'center' },
  vsPlayerBottom: { alignItems: 'center' },
  
  vsName: { fontFamily: 'TitanOne_400Regular', color: 'white', fontSize: 24, marginVertical: 5, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 5 },
  vsStats: { alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.3)', paddingHorizontal: 15, paddingVertical: 5, borderRadius: 10 },
  vsRank: { color: '#FFD700', fontWeight: '900', fontSize: 16 },
  vsSub: { color: '#ccc', fontSize: 10, fontWeight: 'bold', marginTop: 2 },
  
  vsBadge: { 
      width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFD700', 
      justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: 'white',
      shadowColor: '#000', shadowOffset: {width:0, height:0}, shadowOpacity:0.5, shadowRadius: 10,
      zIndex: 10 // On top
  },
  vsText: { fontFamily: 'TitanOne_400Regular', fontSize: 24, color: '#C77D00' },
  
  vsFooter: { alignItems: 'center', paddingBottom: 40, height: 200, justifyContent: 'center' },
  getReadyLabel: { color: '#FFD700', fontSize: 24, fontFamily: 'TitanOne_400Regular', marginBottom: 10 },
  countdownBig: { fontSize: 100, fontWeight: '900', color: 'white', textShadowColor: 'black', textShadowRadius: 10 },

  tapContainer: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  tapButton: { width: 260, height: 260, backgroundColor: '#FFD700', borderRadius: 130, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, elevation: 10, zIndex: 1 },
  tapButtonInner: { width: 230, height: 230, borderRadius: 115, borderWidth: 5, borderColor: '#FFF', justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFC800' },
  tapText: { fontSize: 50, fontWeight: '900', color: 'white', fontStyle: 'italic' },
  messageBubble: { position: 'absolute', left: -10, top: -80, backgroundColor: 'white', paddingVertical: 10, paddingHorizontal: 15, borderRadius: 20, zIndex: 99, shadowColor: '#000', shadowOffset: {width:2, height:2}, shadowOpacity:0.3, maxWidth: 220, flexDirection: 'row', alignItems: 'center', gap: 10 },
  bubbleImage: { width: 40, height: 40 },
  messageText: { color: '#333', fontWeight: 'bold', fontSize: 16, flexShrink: 1 },
  bubbleArrow: { position: 'absolute', bottom: -10, left: 20, width: 0, height: 0, borderLeftWidth: 10, borderLeftColor: 'transparent', borderRightWidth: 10, borderRightColor: 'transparent', borderTopWidth: 10, borderTopColor: 'white' },
  footer: { alignItems: 'center', marginBottom: 20, position: 'relative', width: '100%' },
  scoreLabel: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  score: { fontSize: 50, fontWeight: '900', color: 'white' },
  emojiBtn: { position: 'absolute', bottom: 10, backgroundColor: 'white', width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.2, elevation: 5, padding: 10 },
  emojiLeft: { left: 0 },
  emojiRight: { right: 0 },
  emojiBtnImage: { width: '100%', height: '100%' },
});