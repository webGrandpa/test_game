import { db } from "../firebaseConfig";
import { 
  ref, set, push, onValue, off, runTransaction, get, update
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
  // 👇 NEW: Added this missing function so ResultsScreen works
  getRoom: async (roomId) => {
    try {
      const snapshot = await get(ref(db, `rooms/${roomId}`));
      if (!snapshot.exists()) return null;
      
      const data = snapshot.val();
      
      // Convert players Object to Array immediately to prevent frontend crashes
      const playersArray = data.players 
        ? Object.values(data.players)
        : [];

      return { ...data, players: playersArray };
    } catch (error) {
      console.error("Error getting room:", error);
      return null;
    }
  },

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
        splitMethod: splitMethod, // New Field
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

  joinRoom: async (roomId, playerName) => {
    try {
      const roomRef = ref(db, `rooms/${roomId}`);
      const snapshot = await get(roomRef);

      if (!snapshot.exists()) throw new Error("Room does not exist.");
      const roomData = snapshot.val();

      // Check if player is already inside (for Re-joining/Rematch)
      const players = roomData.players || {};
      const existingPlayer = Object.keys(players).find(key => players[key].name === playerName);
      if (existingPlayer) return existingPlayer;

      // If playing and not inside, block
      if (roomData.status === 'playing') throw new Error("Game in progress.");

      // Check Limits
      const count = Object.keys(players).length;
      if ((roomData.gameMode === 'duel' || roomData.gameMode === 'online_duel') && count >= 2) {
        throw new Error("Room full.");
      }
      if (roomData.gameMode === 'online_royale' && count >= 10) {
        throw new Error("Room full.");
      }

      // Join
      const newPlayerRef = push(ref(db, `rooms/${roomId}/players`));
      await set(newPlayerRef, {
        id: newPlayerRef.key,
        name: playerName,
        score: 0,
        reaction: '',
        joinedAt: Date.now()
      });

      return newPlayerRef.key;
    } catch (error) {
      console.error("Error joining:", error);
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
      await runTransaction(scoreRef, (score) => (score || 0) + 1);
    } catch (error) { console.error(error); }
  },

  updateRoomStatus: async (roomId, newStatus) => {
    await set(ref(db, `rooms/${roomId}/status`), newStatus);
  },

  sendReaction: async (roomId, playerId, emoji) => {
    const rRef = ref(db, `rooms/${roomId}/players/${playerId}`);
    await update(rRef, { reaction: emoji });
    setTimeout(() => update(rRef, { reaction: '' }), 2500);
  },

  requestRematch: async (roomId, requesterName) => {
    await update(ref(db, `rooms/${roomId}`), { rematchStatus: 'requested', rematchRequester: requesterName });
  },

  declineRematch: async (roomId) => {
    await update(ref(db, `rooms/${roomId}`), { rematchStatus: 'declined' });
  },

  resetRoom: async (roomId) => {
    const roomRef = ref(db, `rooms/${roomId}`);
    const snapshot = await get(roomRef);
    if(!snapshot.exists()) return;
    
    const updates = {};
    updates[`rooms/${roomId}/status`] = 'waiting';
    updates[`rooms/${roomId}/rematchStatus`] = 'none';
    updates[`rooms/${roomId}/rematchRequester`] = null;

    const players = snapshot.val().players || {};
    Object.keys(players).forEach(key => {
        updates[`rooms/${roomId}/players/${key}/score`] = 0;
        updates[`rooms/${roomId}/players/${key}/reaction`] = '';
    });

    await update(ref(db), updates);
  }
};

export default RoomService;