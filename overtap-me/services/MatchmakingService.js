import { db } from "../firebaseConfig";
import { 
  ref, get, query, orderByChild, limitToLast 
} from "firebase/database";
import RoomService from "./RoomService";

const MatchmakingService = {
  
  /**
   * Finds an available room for the given mode.
   * If none found, creates a new one.
   */
  findOrCreateMatch: async (playerName, desiredMode) => {
    try {
      const roomsRef = ref(db, 'rooms');
      
      // 👇 FIX: Order by 'createdAt' to see the NEWEST rooms first
      // We grab the last 50 rooms to be safe.
      const recentRoomsQuery = query(roomsRef, orderByChild('createdAt'), limitToLast(50));
      const snapshot = await get(recentRoomsQuery);

      let matchRoomId = null;

      if (snapshot.exists()) {
        const rooms = snapshot.val();
        // Convert object to array and reverse it (newest first)
        const roomsArray = Object.values(rooms).reverse();

        const foundRoom = roomsArray.find(room => {
          // 1. Must be waiting
          if (room.status !== 'waiting') return false;
          
          // 2. Must be the right game mode
          if (room.gameMode !== desiredMode) return false;

          // 3. Must have space
          const playerCount = room.players ? Object.keys(room.players).length : 0;
          
          if (desiredMode === 'online_duel' && playerCount < 2) return true;
          if (desiredMode === 'online_royale' && playerCount < 10) return true;
          
          return false;
        });
        
        if (foundRoom) matchRoomId = foundRoom.id;
      }

      if (matchRoomId) {
        console.log("Match Found:", matchRoomId);
        return matchRoomId; // Return ID so Lobby can join
      } else {
        console.log("No match found, creating new room...");
        return await RoomService.createRoom(desiredMode, 0, ''); 
      }

    } catch (error) {
      console.error("Matchmaking error:", error);
      throw error;
    }
  }
};

export default MatchmakingService;