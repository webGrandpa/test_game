import { db } from "../firebaseConfig";
import { 
  ref, 
  set, 
  push, 
  onValue, 
  off, 
  runTransaction, 
  get,
  child 
} from "firebase/database";

/**
 * Generates a random 4-character uppercase alphanumeric code.
 */
const generateRoomCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

const RoomService = {
  /**
   * Creates a new room with a unique 4-digit ID.
   * @param {string} gameMode - e.g., 'BILL_SPLIT', 'WINNER_TAKES_ALL'
   */
  createRoom: async (gameMode) => {
    try {
      const roomId = generateRoomCode();
      const roomRef = ref(db, `rooms/${roomId}`);
      
      // Initialize room structure
      await set(roomRef, {
        id: roomId,
        status: 'waiting', // waiting, playing, finished
        gameMode: gameMode,
        createdAt: Date.now(),
        players: {} 
      });

      return roomId;
    } catch (error) {
      console.error("Error creating room:", error);
      throw error;
    }
  },

  /**
   * Adds a player to the room.
   */
  joinRoom: async (roomId, playerName) => {
    try {
      // Reference to the specific room
      const roomRef = ref(db, `rooms/${roomId}`);
      const snapshot = await get(roomRef);

      if (!snapshot.exists()) {
        throw new Error("Room does not exist.");
      }

      if (snapshot.val().status !== 'waiting') {
        throw new Error("Game is already in progress.");
      }

      // Generate a unique ID for the player within the room
      const playersRef = ref(db, `rooms/${roomId}/players`);
      const newPlayerRef = push(playersRef);
      
      await set(newPlayerRef, {
        id: newPlayerRef.key,
        name: playerName,
        score: 0,
        joinedAt: Date.now()
      });

      return newPlayerRef.key; // Return the player's ID for local storage
    } catch (error) {
      console.error("Error joining room:", error);
      throw error;
    }
  },

  /**
   * Subscribes to real-time updates for a specific room.
   * returns the unsubscribe function (off).
   */
  listenToRoom: (roomId, callback) => {
    const roomRef = ref(db, `rooms/${roomId}`);
    
    const unsubscribe = onValue(roomRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        // Convert players object to array for easier frontend mapping
        const playersArray = data.players 
          ? Object.values(data.players).sort((a, b) => b.score - a.score) 
          : [];
        
        callback({ ...data, players: playersArray });
      } else {
        callback(null);
      }
    });

    return () => off(roomRef, unsubscribe);
  },

  /**
   * CRITICAL: Transactional score increment.
   */
  incrementScore: async (roomId, playerId) => {
    if (!roomId || !playerId) return;

    const scoreRef = ref(db, `rooms/${roomId}/players/${playerId}/score`);

    try {
      // runTransaction ensures that if multiple people tap at the exact same millisecond,
      // the server processes them one by one, ensuring no taps are lost.
      await runTransaction(scoreRef, (currentScore) => {
        // If score is null/undefined, treat as 0. Otherwise increment.
        return (currentScore || 0) + 1;
      });
    } catch (error) {
      console.error("Transaction failed: ", error);
    }
  }
};

export default RoomService;