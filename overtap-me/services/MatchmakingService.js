import { db } from "../firebaseConfig";
import {
  ref, get, query, orderByChild, limitToLast
} from "firebase/database";
import RoomService from "./RoomService";
import { captureError } from "./Monitoring";
import { dbPaths } from "./dbPaths";
import { capacityFor } from "../constants/GameModes";

// ოთახები ბაზიდან არ იშლება ავტომატურად — ძველი "waiting" ოთახები მკვდარი სესიებიდან რჩება.
// მოჩვენება-ოთახში რომ არ შევიყვანოთ მოთამაშე, მხოლოდ ბოლო 10 წუთის ოთახებს ვიხილავთ.
const MAX_ROOM_AGE_MS = 10 * 60 * 1000;

// 🛡️ ორმაგი შექმნის race-ის შემოწმებამდე ლოდინი
const DOUBLE_CREATE_RECHECK_MS = 2000;

/** მოძებნის desiredMode-ის მქონე, ლოდინში მყოფ, თავისუფალადგილიან ოთახს. */
const findWaitingRoom = async (desiredMode, excludeRoomId = null, olderThan = Infinity) => {
  const roomsRef = ref(db, dbPaths.rooms());
  let snapshot;

  try {
    const q = query(roomsRef, orderByChild('createdAt'), limitToLast(50));
    snapshot = await get(q);
  } catch (queryError) {
    captureError(queryError, 'matchmaking-index-fallback');
    snapshot = await get(roomsRef);
  }

  if (!snapshot.exists()) return null;

  // ყველაზე ძველი შესაფერისი ოთახი — დეტერმინისტული წესი, რომ ორი მაძებარი ერთზე შეთანხმდეს
  const roomsArray = Object.values(snapshot.val()).sort((a, b) => a.createdAt - b.createdAt);

  return roomsArray.find(room => {
    if (room.id === excludeRoomId) return false;
    if (typeof room.createdAt !== 'number') return false; // 🛡️ NaN-შედარებები fail-open-ს იწვევდა
    if (room.createdAt >= olderThan) return false;
    if (Date.now() - room.createdAt > MAX_ROOM_AGE_MS) return false; // 👻 მოჩვენება-ოთახი
    if (room.status !== 'waiting') return false;
    if (room.gameMode !== desiredMode) return false;

    const playerCount = room.players ? Object.keys(room.players).length : 0;
    return playerCount < capacityFor(desiredMode);
  }) || null;
};

const MatchmakingService = {

  /**
   * თამაშის მოძებნა ან ახალი ოთახის შექმნა.
   * აბრუნებს { roomId, playerId }: playerId ივსება მხოლოდ მაშინ, თუ არსებულ ოთახს
   * შევუერთდით — Cancel/timeout-ის შემთხვევაში გამომძახებელმა leaveRoom-ით უნდა გაასუფთაოს.
   */
  findOrCreateMatch: async (playerName, desiredMode) => {
    try {
      // ⚡ პარალელურად — rank/stats და ოთახის ძებნა ერთმანეთზე დამოკიდებული არ არის
      const { UserService } = require('../services/UserService'); // Lazy import to avoid cycle
      const RankService = require('../services/RankService').default;

      const userId = await UserService.getUserId();
      const [rank, stats, foundRoom] = await Promise.all([
        RankService.getRank(userId),
        UserService.getLocalStats(),
        findWaitingRoom(desiredMode),
      ]);

      let joinWasAttempted = false;

      if (foundRoom) {
        try {
          const playerId = await RoomService.joinRoom(foundRoom.id, playerName, stats, rank, userId);
          return { roomId: foundRoom.id, playerId };
        } catch {
          // ოთახი ჩვენს თვალწინ გაივსო — გადავდივართ ახლის შექმნაზე
          joinWasAttempted = true;
        }
      }

      const newRoomId = await RoomService.createRoom(desiredMode, 0, '');

      // 🛡️ ორმაგი შექმნის race: ორმა მოთამაშემ ერთდროულად ვერ იპოვა ოთახი და ორივემ შექმნა.
      // ცოტა ხანში ვამოწმებთ: თუ ჩვენზე ძველი ლოდინში მყოფი ოთახი გამოჩნდა, მას ვუერთდებით
      // და ჩვენს (ჯერ კიდევ ცარიელ) ოთახს ვშლით. join-ის ცდისას race არ გვეხება — გამოვტოვებთ.
      if (!joinWasAttempted) {
        await new Promise(resolve => setTimeout(resolve, DOUBLE_CREATE_RECHECK_MS));

        const myRoom = await RoomService.getRoom(newRoomId);
        const myRoomIsEmpty = !myRoom || (myRoom.players || []).length === 0;

        if (myRoomIsEmpty) {
          const olderRoom = await findWaitingRoom(desiredMode, newRoomId, myRoom?.createdAt ?? Infinity);
          if (olderRoom) {
            try {
              const playerId = await RoomService.joinRoom(olderRoom.id, playerName, stats, rank, userId);
              await RoomService.deleteRoomIfEmpty(newRoomId);
              return { roomId: olderRoom.id, playerId };
            } catch {
              // ვერ გადავედით — საკუთარ ოთახში ვრჩებით
            }
          }
        }
      }

      // ლობი თავად შემიყვანს ამ ოთახში (lobby/[id].js იძახებს joinRoom-ს)
      return { roomId: newRoomId, playerId: null };

    } catch (error) {
      captureError(error, 'matchmaking');
      throw error;
    }
  }
};

export default MatchmakingService;
