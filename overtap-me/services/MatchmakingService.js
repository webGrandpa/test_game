import { db } from "../firebaseConfig";
import { 
  ref, get, query, orderByChild, limitToLast 
} from "firebase/database";
import RoomService from "./RoomService";

const MatchmakingService = {
  
  findOrCreateMatch: async (playerName, desiredMode) => {
    console.log(`🔎 Start Matchmaking for: ${desiredMode}`);
    const roomsRef = ref(db, 'rooms');

    try {
      // 🏆 Fetch Rank before joining
      const { UserService } = require('../services/UserService'); // Lazy import to avoid cycle if any
      const RankService = require('../services/RankService').default;
      
      const userId = await UserService.getUserId();
      const rank = await RankService.getRank(userId);
      console.log(`🏆 My Rank: ${rank}`);

      let snapshot;

      try {
        const q = query(roomsRef, orderByChild('createdAt'), limitToLast(50));
        snapshot = await get(q);
      } catch (queryError) {
        console.warn("⚠️ Index missing? Falling back to simple fetch.", queryError);
        snapshot = await get(roomsRef);
      }

      let matchRoomId = null;

      if (snapshot.exists()) {
        const rooms = snapshot.val();

        const roomsArray = Object.values(rooms).sort((a, b) => b.createdAt - a.createdAt);

        const foundRoom = roomsArray.find(room => {
          if (room.status !== 'waiting') return false;
          
          if (room.gameMode !== desiredMode) return false;

          // C. Must have space
          const playerCount = room.players ? Object.keys(room.players).length : 0;
          
          if (desiredMode === 'online_duel' && playerCount < 2) return true;
          if (desiredMode === 'online_royale' && playerCount < 5) return true;
          
          return false;
        });
        
        if (foundRoom) matchRoomId = foundRoom.id;
      }

      if (matchRoomId) {
        console.log("✅ Match Found! Joining Room:", matchRoomId);
 
        // 👇 Pass Rank here
        await RoomService.joinRoom(matchRoomId, playerName, { wins: 0, gamesPlayed: 0 }, rank);
        
        return matchRoomId; 
      } else {
        console.log("⚠️ No match found. Creating new room...");
        
        // Create Room logic (Join happens in Lobby usually for creator? No wait, logic says joinRoom inside lobby... wait)
        // Wait, MatchmakingService returns an ID. The caller (online.js) replaces route to Lobby.
        // The Lobby then calls RoomService.joinRoom. 
        // Ah! `MatchmakingService` calls `joinRoom` ONLY IF match is found.
        // If creating new room, it returns ID, and Lobby calls joinRoom?
        
        // Let's check `app/lobby/[id].js`. It calls `joinRoom` on mount.
        // So `MatchmakingService.findOrCreateMatch` logic on line 51 calls `joinRoom` if match found.
        // BUT `lobby/[id].js` ALSO calls `joinRoom` on line 30.
        // RoomService.joinRoom handles "already in room" check (line 71), so double join is safe.
        // HOWEVER, `lobby/[id].js` needs to pass the rank too!
        
        const newRoomId = await RoomService.createRoom(desiredMode, 0, ''); 
        
        // We should PROBABLY join here too to ensure slot is taken? 
        // Or relying on Lobby is fine? 
        // Existing logic relies on Lobby for creator. 
        // Existing logic for Joining Match (Line 51 of original) DOES call joinRoom.
        
        return newRoomId;
      }

    } catch (error) {
      console.error("❌ Matchmaking Fatal Error:", error);
      throw error;
    }
  }
};

export default MatchmakingService;