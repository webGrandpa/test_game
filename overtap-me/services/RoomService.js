import { db } from "../firebaseConfig";
import {
  ref, set, push, onValue, runTransaction, get, update, serverTimestamp, remove, onDisconnect
} from "firebase/database";
import { AuthService } from "./AuthService";
import { captureError } from "./Monitoring";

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
      // 🔐 ჯერ ავტორიზაცია დასრულდეს — მკაცრი წესებით უავტორიზაციო ჩაწერა უარყოფილია
      await AuthService.getUid();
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
        createdAt: serverTimestamp(), // ⏰ სერვერის დრო — კლიენტების საათის აცდენა ვერ არევს matchmaking-ის შედარებებს
        players: {}
      });

      return roomId;
    } catch (error) {
      console.error("Error creating room:", error);
      throw error;
    }
  },

  // ➕ JOIN ROOM
  // 🛡️ ტრანზაქციული: ორი მოთამაშე ერთდროულად რომ შემოვიდეს, capacity check-ი ატომურად სრულდება
  // (ძველი get-then-push ვერსიით 2-კაციან დუელში მე-3 მოთამაშეც ხვდებოდა).
  // deviceId — მოწყობილობის მუდმივი ID: "უკვე ოთახში ვარ" შემოწმება მისით ხდება და არა სახელით
  // (ორ მოთამაშეს ერთი და იგივე default სახელი რომ ჰქონდეს, ერთ player-ს აღარ გაინაწილებენ).
  joinRoom: async (roomId, playerName, stats = { wins: 0, gamesPlayed: 0 }, rank = 500, deviceId = null) => {
    try {
      // 🔐 ჯერ ავტორიზაცია დასრულდეს — მკაცრი წესებით უავტორიზაციო ჩაწერა უარყოფილია
      await AuthService.getUid();
      const roomRef = ref(db, `rooms/${roomId}`);
      const snapshot = await get(roomRef);
      if (!snapshot.exists()) throw new Error("Room does not exist.");

      let joinedPlayerId = null;
      let failReason = null;

      await runTransaction(roomRef, (roomData) => {
        if (roomData === null) return roomData; // ლოკალური ქეში ცარიელია — SDK სერვერის მონაცემებით ხელახლა გაუშვებს

        joinedPlayerId = null;
        failReason = null;

        const players = roomData.players || {};

        // 1. Check if already in room
        const existingPlayer = Object.values(players).find(p =>
          deviceId ? p.deviceId === deviceId : p.name === playerName
        );
        if (existingPlayer) {
          joinedPlayerId = existingPlayer.id;
          // ♻️ ხელახლა შემოსვლისას ძველი "წავიდა/დაასრულა" ნიშნები იწმინდება —
          // თორემ rematch-ში მოწინააღმდეგე სამუდამოდ "Opponent left"-ს დაინახავდა
          existingPlayer.left = null;
          existingPlayer.finished = null;
          return roomData;
        }

        // 2. Check if game is already playing
        if (roomData.status === 'playing') {
          failReason = "Game in progress.";
          return; // undefined → ტრანზაქცია წყდება
        }

        // 3. Check Capacity (ატომურად!)
        const count = Object.keys(players).length;
        const isDuel = (roomData.gameMode || '').includes('duel');
        const isRoyale = roomData.gameMode === 'online_royale';

        if (isDuel && count >= 2) { failReason = "Room is full (2/2)."; return; }
        if (isRoyale && count >= 5) { failReason = "Room is full (5/5)."; return; }

        // 4. Add Player
        const newKey = push(ref(db, `rooms/${roomId}/players`)).key;
        joinedPlayerId = newKey;
        if (!roomData.players) roomData.players = {};
        roomData.players[newKey] = {
          id: newKey,
          name: playerName,
          score: 0,
          reaction: '',
          wins: stats.wins || 0, // Save stats to display in lobby
          gamesPlayed: stats.gamesPlayed || 0,
          joinedAt: Date.now(),
          rank: rank, // 🏆 SAVE RANK
          deviceId: deviceId || null
        };
        return roomData;
      });

      if (failReason) throw new Error(failReason);
      if (!joinedPlayerId) throw new Error("Room does not exist.");

      return joinedPlayerId;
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

  // 👆 INCREMENT SCORE (Atomic Transaction, batch)
  // ტრანზაქცია ყოველ ცალკეულ tap-ზე ძალიან ძვირი იყო — თამაშის ეკრანი ახლა
  // ~500ms-ში ერთხელ აგზავნის დაგროვილ tap-ებს ერთიანად.
  incrementScoreBy: async (roomId, playerId, amount) => {
    if (!roomId || !playerId || !amount) return;
    const scoreRef = ref(db, `rooms/${roomId}/players/${playerId}/score`);
    await runTransaction(scoreRef, (score) => (score || 0) + amount);
  },

  // 🏁 MARK FINISHED — results ეკრანი rank-ს მხოლოდ მაშინ ითვლის, როცა ყველა finished-ია
  markPlayerFinished: async (roomId, playerId) => {
    if (!roomId || !playerId) return;
    await update(ref(db, `rooms/${roomId}/players/${playerId}`), { finished: true });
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

  // ↩️ CANCEL REMATCH — მომთხოვნელს შეუძლია ლოდინის გაუქმება (გაჭედვის საწინააღმდეგო)
  cancelRematch: async (roomId) => {
    await update(ref(db, `rooms/${roomId}`), {
      rematchStatus: 'none',
      rematchRequester: null
    });
  },

  // 🚪 MARK LEFT — results-დან გასვლისას ვნიშნავთ (არ ვშლით, რომ ცხრილი არ დაინგრეს);
  // მოწინააღმდეგე ხედავს "Opponent left"-ს და რევანშს აღარ ელოდება
  markPlayerLeft: async (roomId, playerId) => {
    if (!roomId || !playerId) return;
    try {
      await update(ref(db, `rooms/${roomId}/players/${playerId}`), { left: true });
    } catch (error) {
      console.warn("markPlayerLeft failed:", error);
    }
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
        updates[`rooms/${roomId}/players/${key}/finished`] = null; // 🏁 ახალი რაუნდისთვის
        updates[`rooms/${roomId}/players/${key}/left`] = null;     // 🚪 "წავიდა" ნიშანიც იწმინდება
    });

    await update(ref(db), updates);
  },

  // 🚪 LEAVE ROOM — მოთამაშის ჩანაწერის წაშლა, რომ მოწინააღმდეგემ "მოჩვენება" აღარ ნახოს
  leaveRoom: async (roomId, playerId) => {
    if (!roomId || !playerId) return;
    try {
      await remove(ref(db, `rooms/${roomId}/players/${playerId}`));
      await RoomService.deleteRoomIfEmpty(roomId);
    } catch (error) {
      captureError(error, 'leave-room');
    }
  },

  // 🔌 PRESENCE (ლობი) — კავშირის გაწყვეტისას (კრაში, ინტერნეტის დაკარგვა, აპის მოკვლა)
  // სერვერი თვითონ შლის მოთამაშეს ოთახიდან. აბრუნებს cancel ფუნქციას.
  registerPresence: (roomId, playerId) => {
    if (!roomId || !playerId) return () => {};
    const playerRef = ref(db, `rooms/${roomId}/players/${playerId}`);
    const disconnectHandler = onDisconnect(playerRef);
    disconnectHandler.remove().catch((error) => {
      captureError(error, 'presence-register');
    });
    return () => disconnectHandler.cancel().catch(() => {});
  },

  // 🔌 PRESENCE (თამაში) — თამაშისას გათიშვაზე მოთამაშეს კი არ ვშლით (ქულები/ცხრილი
  // არ უნდა დაინგრეს), არამედ finished+left ეწერება: მოწინააღმდეგის results მაშინვე
  // დასრულდება და "Opponent left"-საც დაინახავს, ლოდინში აღარ გაიჭედება.
  registerGamePresence: (roomId, playerId) => {
    if (!roomId || !playerId) return () => {};
    const playerRef = ref(db, `rooms/${roomId}/players/${playerId}`);
    const disconnectHandler = onDisconnect(playerRef);
    disconnectHandler.update({ finished: true, left: true }).catch((error) => {
      captureError(error, 'game-presence-register');
    });
    return () => disconnectHandler.cancel().catch(() => {});
  },

  // 🗑️ DELETE ROOM IF EMPTY — matchmaking-ის ორმაგი შექმნის race-ის მოსაგვარებლად
  deleteRoomIfEmpty: async (roomId) => {
    if (!roomId) return;
    try {
      await runTransaction(ref(db, `rooms/${roomId}`), (room) => {
        if (room === null) return room;
        const count = room.players ? Object.keys(room.players).length : 0;
        if (count === 0 && room.status === 'waiting') return null; // წაშლა
        return room; // ვინმე უკვე შემოვიდა — ვტოვებთ
      });
    } catch (error) {
      console.warn('deleteRoomIfEmpty failed:', error);
    }
  },

  // 🏳️ RESOLVE TIE (Give Up)
  resolveTie: async (roomId, winnerId) => {
      await update(ref(db, `rooms/${roomId}`), {
          tieResolution: { winnerId, reason: 'surrender' }
      });
  }
};

export default RoomService;