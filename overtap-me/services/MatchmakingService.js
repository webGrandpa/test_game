import { db } from "../firebaseConfig";
import {
  ref, get, query, orderByChild, limitToLast
} from "firebase/database";
import RoomService from "./RoomService";

// ოთახები ბაზიდან არ იშლება — ძველი "waiting" ოთახები მკვდარი სესიებიდან რჩება.
// მოჩვენება-ოთახში რომ არ შევიყვანოთ მოთამაშე, მხოლოდ ბოლო 10 წუთის ოთახებს ვიხილავთ.
const MAX_ROOM_AGE_MS = 10 * 60 * 1000;

// მოძებნის desiredMode-ის მქონე, ლოდინში მყოფ, თავისუფალი ადგილიან ოთახს
const findWaitingRoom = async (desiredMode, excludeRoomId = null, olderThan = Infinity) => {
  const roomsRef = ref(db, 'rooms');
  let snapshot;

  try {
    const q = query(roomsRef, orderByChild('createdAt'), limitToLast(50));
    snapshot = await get(q);
  } catch (queryError) {
    console.warn("⚠️ Index missing? Falling back to simple fetch.", queryError);
    snapshot = await get(roomsRef);
  }

  if (!snapshot.exists()) return null;

  // ყველაზე ძველი შესაფერისი ოთახი — დეტერმინისტული წესი, რომ ორი მაძებარი ერთ ოთახზე შეთანხმდეს
  const roomsArray = Object.values(snapshot.val()).sort((a, b) => a.createdAt - b.createdAt);

  return roomsArray.find(room => {
    if (room.id === excludeRoomId) return false;
    if (room.createdAt >= olderThan) return false;
    if (Date.now() - room.createdAt > MAX_ROOM_AGE_MS) return false; // 👻 მოჩვენება-ოთახი
    if (room.status !== 'waiting') return false;
    if (room.gameMode !== desiredMode) return false;

    const playerCount = room.players ? Object.keys(room.players).length : 0;
    if (desiredMode === 'online_duel' && playerCount < 2) return true;
    if (desiredMode === 'online_royale' && playerCount < 5) return true;
    return false;
  }) || null;
};

const MatchmakingService = {

  findOrCreateMatch: async (playerName, desiredMode) => {
    console.log(`🔎 Start Matchmaking for: ${desiredMode}`);

    try {
      // 🏆 Fetch Rank + Stats before joining
      const { UserService } = require('../services/UserService'); // Lazy import to avoid cycle if any
      const RankService = require('../services/RankService').default;

      // ⚡ პარალელურად — rank/stats და ოთახის ძებნა ერთმანეთზე დამოკიდებული არ არის
      const userId = await UserService.getUserId();
      const [rank, stats, foundRoom] = await Promise.all([
        RankService.getRank(userId),
        UserService.getLocalStats(), // 📊 რეალური სტატისტიკა ლობის ბარათისთვის
        findWaitingRoom(desiredMode),
      ]);
      console.log(`🏆 My Rank: ${rank}`);

      let joinWasAttempted = false;

      if (foundRoom) {
        console.log("✅ Match Found! Joining Room:", foundRoom.id);
        try {
          const playerId = await RoomService.joinRoom(foundRoom.id, playerName, stats, rank, userId);
          // playerId ვბრუნდება, რომ Cancel/timeout-ის შემთხვევაში გამომძახებელმა
          // leaveRoom-ით ამოგვშალოს — თორემ მოწინააღმდეგე "მოჩვენების" წინააღმდეგ ითამაშებდა
          return { roomId: foundRoom.id, playerId };
        } catch (joinError) {
          // ოთახი ჩვენს თვალწინ გაივსო — გადავდივართ ახლის შექმნაზე
          joinWasAttempted = true;
          console.warn("Join failed (room filled?), creating new room instead:", joinError.message);
        }
      }

      console.log("⚠️ No match found. Creating new room...");
      const newRoomId = await RoomService.createRoom(desiredMode, 0, '');

      // 🛡️ ორმაგი შექმნის race: ორმა მოთამაშემ ერთდროულად რომ ვერ იპოვა ოთახი, ორივე ქმნის
      // თითო ცარიელს და ვერასდროს ხვდებიან ერთმანეთს. ცოტა ხანში ვამოწმებთ: თუ ჩვენზე ძველი
      // ლოდინში მყოფი ოთახი გამოჩნდა, მას ვუერთდებით და ჩვენს (ჯერ კიდევ ცარიელ) ოთახს ვშლით.
      // (თუ join უკვე ვცადეთ, ე.ი. ოთახები ჩანან და ეს race არ გვეხება — 2წმ ლოდინს ვტოვებთ.)
      if (!joinWasAttempted) {
        await new Promise(resolve => setTimeout(resolve, 2000));

        const myRoom = await RoomService.getRoom(newRoomId);
        const myRoomIsEmpty = !myRoom || (myRoom.players || []).length === 0;

        if (myRoomIsEmpty) {
          const olderRoom = await findWaitingRoom(desiredMode, newRoomId, myRoom?.createdAt ?? Infinity);
          if (olderRoom) {
            try {
              const playerId = await RoomService.joinRoom(olderRoom.id, playerName, stats, rank, userId);
              await RoomService.deleteRoomIfEmpty(newRoomId);
              console.log("🔀 Switched to older waiting room:", olderRoom.id);
              return { roomId: olderRoom.id, playerId };
            } catch (switchError) {
              console.warn("Switch failed, keeping own room:", switchError.message);
            }
          }
        }
      }

      // ლობი თავად შემიყვანს ამ ოთახში (lobby/[id].js იძახებს joinRoom-ს)
      return { roomId: newRoomId, playerId: null };

    } catch (error) {
      console.error("❌ Matchmaking Fatal Error:", error);
      throw error;
    }
  }
};

export default MatchmakingService;