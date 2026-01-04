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

      // 1. Try to fetch rooms sorted by Newest (Requires Firebase Index)
      try {
        const q = query(roomsRef, orderByChild('createdAt'), limitToLast(50));
        snapshot = await get(q);
      } catch (queryError) {
        console.warn("⚠️ Index missing? Falling back to simple fetch.", queryError);
        // Fallback: Fetch all rooms if index fails (Prevents App Crash)
        snapshot = await get(roomsRef);
      }

      let matchRoomId = null;

      if (snapshot.exists()) {
        const rooms = snapshot.val();
        
        // Convert object to array and sort manually (Newest First)
        // This ensures we fill active rooms before old empty ones
        const roomsArray = Object.values(rooms).sort((a, b) => b.createdAt - a.createdAt);

        const foundRoom = roomsArray.find(room => {
          // A. Must be waiting
          if (room.status !== 'waiting') return false;
          
          // B. Must be the right game mode
          if (room.gameMode !== desiredMode) return false;

          // C. Must have space
          const playerCount = room.players ? Object.keys(room.players).length : 0;
          
          if (desiredMode === 'online_duel' && playerCount < 2) return true;
          if (desiredMode === 'online_royale' && playerCount < 10) return true;
          
          return false;
        });
        
        if (foundRoom) matchRoomId = foundRoom.id;
      }

      if (matchRoomId) {
        console.log("✅ Match Found! Joining Room:", matchRoomId);
        
        // 🚨 CRITICAL FIX: Join the room NOW to reserve the slot.
        // If we don't do this here, another player might steal the spot before the Lobby loads.
        await RoomService.joinRoom(matchRoomId, playerName);
        
        return matchRoomId; 
      } else {
        console.log("⚠️ No match found. Creating new room...");
        
        // Create the room (RoomService automatically joins the creator)
        return await RoomService.createRoom(desiredMode, 0, ''); 
      }

    } catch (error) {
      console.error("❌ Matchmaking Fatal Error:", error);
      throw error;
    }
  }
};

export default MatchmakingService;