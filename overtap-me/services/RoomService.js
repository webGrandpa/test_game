import { db } from "../firebaseConfig";
import { 
  ref, set, push, onValue, runTransaction, get, update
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
  
  // 🔍 GET SINGLE ROOM DATA
  getRoom: async (roomId) => {
    try {
      const snapshot = await get(ref(db, `rooms/${roomId}`));
      if (!snapshot.exists()) return null;
      
      const data = snapshot.val();
      // Safely convert players object to array
      const playersArray = data.players ? Object.values(data.players) : [];

      return { ...data, players: playersArray };
    } catch (error) {
      console.error("Error getting room:", error);
      return null;
    }
  },

  // 🏠 CREATE ROOM
  createRoom: async (gameMode, totalBill = 0, customStake = '', splitMethod = 'standard') => {
    try {
      const roomId = generateRoomCode();
      const roomRef = ref(db, `rooms/${roomId}`);
      
      await set(roomRef, {
        id: roomId,
        status: 'waiting',
        gameMode: gameMode,
        totalBill: totalBill,
        customStake: customStake,
        splitMethod: splitMethod,
        rematchStatus: 'none',
        createdAt: Date.now(),
        players: {} 
      });

      return roomId;
    } catch (error) {
      console.error("Error creating room:", error);
      throw error;
    }
  },

  // ➕ JOIN ROOM
  joinRoom: async (roomId, playerName, stats = { wins: 0, gamesPlayed: 0 }, rank = 500) => {
    try {
      const roomRef = ref(db, `rooms/${roomId}`);
      const snapshot = await get(roomRef);

      if (!snapshot.exists()) throw new Error("Room does not exist.");
      const roomData = snapshot.val();

      const players = roomData.players || {};
      
      // 1. Check if already in room
      const existingPlayer = Object.values(players).find(p => p.name === playerName);
      if (existingPlayer) return existingPlayer.id;

      // 2. Check if game is already playing
      if (roomData.status === 'playing') throw new Error("Game in progress.");

      // 3. Check Capacity
      const count = Object.keys(players).length;
      const isDuel = roomData.gameMode.includes('duel');
      const isRoyale = roomData.gameMode === 'online_royale';

      if (isDuel && count >= 2) throw new Error("Room is full (2/2).");
      if (isRoyale && count >= 5) throw new Error("Room is full (5/5)."); // Adjusted to 5 for your Royale mode

      // 4. Add Player
      const newPlayerRef = push(ref(db, `rooms/${roomId}/players`));
      await set(newPlayerRef, {
        id: newPlayerRef.key,
        name: playerName,
        score: 0,
        reaction: '',
        wins: stats.wins || 0, // Save stats to display in lobby
        gamesPlayed: stats.gamesPlayed || 0,
        joinedAt: Date.now(),
        rank: rank // 🏆 SAVE RANK
      });

      return newPlayerRef.key;
    } catch (error) {
      console.error("Error joining:", error);
      throw error;
    }
  },

  // 🎧 LISTEN TO ROOM UPDATES
  listenToRoom: (roomId, callback) => {
    const roomRef = ref(db, `rooms/${roomId}`);
    
    // onValue returns the Unsubscribe function directly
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

    // Return the unsubscribe function to be called by useEffect cleanup
    return unsubscribe;
  },

  // 👆 INCREMENT SCORE (Atomic Transaction)
  incrementScore: async (roomId, playerId) => {
    if (!roomId || !playerId) return;
    const scoreRef = ref(db, `rooms/${roomId}/players/${playerId}/score`);
    try {
      await runTransaction(scoreRef, (score) => (score || 0) + 1);
    } catch (error) { 
      // console.error("Score update failed", error); // Optional logging
    }
  },

  updateRoomStatus: async (roomId, newStatus) => {
    await set(ref(db, `rooms/${roomId}/status`), newStatus);
  },

  sendReaction: async (roomId, playerId, emoji) => {
    const rRef = ref(db, `rooms/${roomId}/players/${playerId}`);
    await update(rRef, { reaction: emoji });
    // Auto-clear after 2.5s
    setTimeout(() => update(rRef, { reaction: '' }), 2500);
  },

  requestRematch: async (roomId, requesterName) => {
    await update(ref(db, `rooms/${roomId}`), { 
      rematchStatus: 'requested', 
      rematchRequester: requesterName 
    });
  },

  declineRematch: async (roomId) => {
    await update(ref(db, `rooms/${roomId}`), { 
      rematchStatus: 'declined' 
    });
  },

  // 🔄 RESET FOR REMATCH
  resetRoom: async (roomId) => {
    const roomRef = ref(db, `rooms/${roomId}`);
    const snapshot = await get(roomRef);
    if(!snapshot.exists()) return;
    
    const updates = {};
    updates[`rooms/${roomId}/status`] = 'waiting';
    updates[`rooms/${roomId}/rematchStatus`] = 'none';
    updates[`rooms/${roomId}/rematchRequester`] = null;

    // Reset all players scores
    const players = snapshot.val().players || {};
    Object.keys(players).forEach(key => {
        updates[`rooms/${roomId}/players/${key}/score`] = 0;
        updates[`rooms/${roomId}/players/${key}/reaction`] = '';
    });

    await update(ref(db), updates);
  },

  // 🏳️ RESOLVE TIE (Give Up)
  resolveTie: async (roomId, winnerId) => {
      await update(ref(db, `rooms/${roomId}`), {
          tieResolution: { winnerId, reason: 'surrender' }
      });
  }
};

export default RoomService;