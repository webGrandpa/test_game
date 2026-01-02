import React, { useEffect, useState, useMemo } from 'react';
// 1. Add Image to imports
import { View, Text, StyleSheet, TouchableOpacity, Alert, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ScreenWrapper from '../../components/ScreenWrapper';
import RoomService from '../../services/RoomService';
import SoundService from '../../services/SoundService';

export default function GameScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  
  const [countdown, setCountdown] = useState(3);
  const [isCountingDown, setIsCountingDown] = useState(true);
  const [timeLeft, setTimeLeft] = useState(10); 
  const [myScore, setMyScore] = useState(0);
  const [playerId, setPlayerId] = useState(null);
  const [isGameActive, setIsGameActive] = useState(false);
  
  // Reaction State - stores the KEY (e.g., 'snail')
  const [incomingReactionKey, setIncomingReactionKey] = useState(null); 

  // 2. Configuration Map for Reactions
  // Define images and text here so they are easy to manage.
  // Use useMemo so these requires only happen once.
  const REACTION_CONFIG = useMemo(() => ({
    snail: {
        text: "Too Slow!",
        // ⚠️ MAKE SURE YOU PUT YOUR IMAGES HERE
        image: require('../../assets/images/reactions/snail_reaction.png') 
    },
    laugh: {
        text: "Ha Ha Ha!",
        // ⚠️ MAKE SURE YOU PUT YOUR IMAGES HERE
        image: require('../../assets/images/reactions/laugh_reaction.png')
    }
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

    const unsubscribe = RoomService.listenToRoom(id, (data) => {
        if (!playerId) return; 

        if (data && data.players) {
            data.players.forEach(p => {
                // Filter: Check if reaction exists AND it is NOT from me
                // Note: We assume p.reaction now holds the KEY (e.g., 'snail')
                if (p.reaction && p.id !== playerId) {
                    setIncomingReactionKey(p.reaction); 
                }
            });
        }
    });

    return () => unsubscribe();
  }, [playerId]); 

  // Clear emoji automatically
  useEffect(() => {
    if (incomingReactionKey) {
        SoundService.play('tap'); 
        SoundService.vibrate('warning');

        const timer = setTimeout(() => setIncomingReactionKey(null), 2500); // Increased slightly for readability
        return () => clearTimeout(timer);
    }
  }, [incomingReactionKey]);

  // ... runCountdownSequence, startGameTimer, endGame, handleTap remain the same ...
  const runCountdownSequence = () => {
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev > 1) SoundService.play('tick');
        if (prev === 1) {
          clearInterval(interval);
          setIsCountingDown(false);
          setIsGameActive(true);
          startGameTimer();
          SoundService.play('go'); 
          SoundService.vibrate('medium'); 
          return "GO!";
        }
        return prev - 1;
      });
    }, 1000);
  };

  const startGameTimer = () => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          endGame();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const endGame = () => {
    setIsGameActive(false);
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


  // 3. Updated sendEmoji to send the KEY
  const sendEmoji = (reactionKey) => {
    if (!isGameActive) return;
    // We only send the key now, e.g., 'snail'
    RoomService.sendReaction(id, playerId, reactionKey);
    SoundService.vibrate('light'); 
  };

  // Helper to get current reaction data
  const currentReactionData = incomingReactionKey ? REACTION_CONFIG[incomingReactionKey] : null;


  return (
    <ScreenWrapper style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.timerLabel}>
          {isCountingDown ? "GET READY!" : "TIME LEFT"}
        </Text>
        <Text style={[styles.timer, { color: timeLeft < 4 ? '#FF6B6B' : 'white' }]}>
          {isCountingDown ? "" : timeLeft}
        </Text>
      </View>

      <View style={styles.gameArea}>
        
        {/* 5. Updated LEFT SIDE MESSAGE BUBBLE */}
        {currentReactionData && (
            <View style={styles.messageBubble}>
                {/* Show the image and the text side-by-side */}
                <Image 
                  source={currentReactionData.image} 
                  style={styles.bubbleImage} 
                  resizeMode="contain"
                />
                <Text style={styles.messageText}>{currentReactionData.text}</Text>
                <View style={styles.bubbleArrow} />
            </View>
        )}

        {isCountingDown ? (
          <Text style={styles.countdownText}>{countdown}</Text>
        ) : (
          <View style={styles.tapContainer}>
             <TouchableOpacity 
                activeOpacity={0.8}
                onPress={handleTap}
                style={styles.tapButton}
             >
               <View style={styles.tapButtonInner}>
                 <Text style={styles.tapText}>TAP!</Text>
               </View>
             </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <Text style={styles.scoreLabel}>SCORE</Text>
        <Text style={styles.score}>{myScore}</Text>

        {/* 4. Updated BOTTOM CORNER BUTTONS */}
        {!isCountingDown && (
          <>
            <TouchableOpacity 
              style={[styles.emojiBtn, styles.emojiLeft]} 
              // Send the key 'snail'
              onPress={() => sendEmoji("snail")}
            >
              {/* Use Image instead of Text */}
              <Image 
                source={REACTION_CONFIG.snail.image} 
                style={styles.emojiBtnImage}
                resizeMode="contain"
              />
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.emojiBtn, styles.emojiRight]} 
              // Send the key 'laugh'
              onPress={() => sendEmoji("laugh")}
            >
               {/* Use Image instead of Text */}
               <Image 
                source={REACTION_CONFIG.laugh.image} 
                style={styles.emojiBtnImage}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  header: { alignItems: 'center', marginTop: 20, height: 100 },
  timerLabel: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  timer: { fontSize: 80, fontWeight: '900', color: 'white' },
  
  gameArea: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  countdownText: { fontSize: 140, fontWeight: '900', color: '#FFD700' },
  
  tapContainer: { position: 'relative', alignItems: 'center', justifyContent: 'center' },

  tapButton: {
    width: 260, height: 260,
    backgroundColor: '#FFD700', 
    borderRadius: 130, 
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3, elevation: 10,
    zIndex: 1,
  },
  tapButtonInner: {
    width: 230, height: 230, borderRadius: 115,
    borderWidth: 5, borderColor: '#FFF',
    justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFC800', 
  },
  tapText: { fontSize: 50, fontWeight: '900', color: 'white', fontStyle: 'italic' },

  // UPDATED MESSAGE BUBBLE
  messageBubble: {
    position: 'absolute', 
    left: -10, 
    top: -80, // Moved up slightly to accommodate image
    backgroundColor: 'white',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
    zIndex: 99,
    shadowColor: '#000', shadowOffset: {width:2, height:2}, shadowOpacity:0.3,
    maxWidth: 220,
    // Flex row to show image next to text
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  // New style for image inside bubble
  bubbleImage: {
    width: 40,
    height: 40,
  },
  messageText: { color: '#333', fontWeight: 'bold', fontSize: 16, flexShrink: 1 },
  bubbleArrow: {
    position: 'absolute', bottom: -10, left: 20,
    width: 0, height: 0,
    borderLeftWidth: 10, borderLeftColor: 'transparent',
    borderRightWidth: 10, borderRightColor: 'transparent',
    borderTopWidth: 10, borderTopColor: 'white',
  },

  footer: { alignItems: 'center', marginBottom: 20, position: 'relative', width: '100%' },
  scoreLabel: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  score: { fontSize: 50, fontWeight: '900', color: 'white' },

  // UPDATED BOTTOM CORNER BUTTONS
  emojiBtn: {
    position: 'absolute', bottom: 10,
    backgroundColor: 'white', width: 70, height: 70, borderRadius: 35,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.2, elevation: 5,
    // Add padding so image doesn't touch edges
    padding: 10,
  },
  emojiLeft: { left: 0 },
  emojiRight: { right: 0 },
  // Removed emojiIcon style, added image style
  emojiBtnImage: {
    width: '100%',
    height: '100%',
  },
});