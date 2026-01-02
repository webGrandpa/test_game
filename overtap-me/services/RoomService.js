import { db } from "../firebaseConfig";
import { 
  ref, 
  set, 
  push, 
  onValue, 
  off, 
  runTransaction, 
  get 
} from "firebase/database";

const generateRoomCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

const RoomService = {
  createRoom: async (gameMode, totalBill = 0) => {
    try {
      const roomId = generateRoomCode();
      const roomRef = ref(db, `rooms/${roomId}`);
      
      await set(roomRef, {
        id: roomId,
        status: 'waiting',
        gameMode: gameMode,
        totalBill: totalBill, 
        createdAt: Date.now(),
        players: {} 
      });

      return roomId;
    } catch (error) {
      console.error("Error creating room:", error);
      throw error;
    }
  },

  joinRoom: async (roomId, playerName) => {
    try {
      const roomRef = ref(db, `rooms/${roomId}`);
      const snapshot = await get(roomRef);

      if (!snapshot.exists()) {
        throw new Error("Room does not exist.");
      }

      const roomData = snapshot.val();

      // 1. Check Game Status
      if (roomData.status !== 'waiting') {
        throw new Error("Game is already in progress.");
      }

      // 2. 👇 ENFORCE PLAYER LIMITS
      const currentPlayers = roomData.players ? Object.keys(roomData.players).length : 0;
      
      if (roomData.gameMode === 'duel' && currentPlayers >= 2) {
        throw new Error("Duel is full! Only 2 players allowed.");
      }
      // Note: 'bill_split' and 'party' have NO limit (can handle 30+)

      // 3. Add Player
      const playersRef = ref(db, `rooms/${roomId}/players`);
      const newPlayerRef = push(playersRef);
      
      await set(newPlayerRef, {
        id: newPlayerRef.key,
        name: playerName,
        score: 0,
        joinedAt: Date.now()
      });

      return newPlayerRef.key;
    } catch (error) {
      console.error("Error joining room:", error);
      throw error;
    }
  },

  listenToRoom: (roomId, callback) => {
    const roomRef = ref(db, `rooms/${roomId}`);
    
    const unsubscribe = onValue(roomRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const playersArray = data.players 
          ? Object.values(data.players).sort((a, b) => a.joinedAt - b.joinedAt) 
          : [];
        
        callback({ ...data, players: playersArray });
      } else {
        callback(null);
      }
    });

    return () => off(roomRef, unsubscribe);
  },

  incrementScore: async (roomId, playerId) => {
    if (!roomId || !playerId) return;
    const scoreRef = ref(db, `rooms/${roomId}/players/${playerId}/score`);
    try {
      await runTransaction(scoreRef, (currentScore) => (currentScore || 0) + 1);
    } catch (error) {
      console.error("Transaction failed: ", error);
    }
  },

  updateRoomStatus: async (roomId, newStatus) => {
    const statusRef = ref(db, `rooms/${roomId}/status`);
    await set(statusRef, newStatus);
  }
};

export default RoomService;