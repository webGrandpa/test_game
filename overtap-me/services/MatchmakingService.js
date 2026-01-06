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
 
        await RoomService.joinRoom(matchRoomId, playerName);
        
        return matchRoomId; 
      } else {
        console.log("⚠️ No match found. Creating new room...");
        
        return await RoomService.createRoom(desiredMode, 0, ''); 
      }

    } catch (error) {
      console.error("❌ Matchmaking Fatal Error:", error);
      throw error;
    }
  }
};

export default MatchmakingService;