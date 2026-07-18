import { db } from "../firebaseConfig";
import {
  ref, set, onValue, runTransaction, get, update, serverTimestamp, remove, onDisconnect
} from "firebase/database";
import { AuthService } from "./AuthService";
import { captureError } from "./Monitoring";
import { dbPaths } from "./dbPaths";
import { capacityFor } from "../constants/GameModes";

const generateRoomCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// 🔐 სქემა v2: მოთამაშეები auth.uid-ით არიან გასაღებული (rooms/{id}/players/{uid}).
// მკაცრი წესებით საკუთარი node-ის ჩაწერა მხოლოდ საკუთარ uid-ს შეუძლია — მოწინააღმდეგის
// ქულის გაყალბება შეუძლებელია. მშობელ node-ზე write არ გაიცემა (გაუქმება ვეღარ მოხდებოდა),
// ამიტომ ოთახის ველები ყოველთვის ინდივიდუალური მისამართებით (multi-path update) იწერება.

// ოთახის დონის ველები, რომლებსაც deleteRoomIfEmpty ასუფთავებს
const ROOM_FIELDS = [
  'id', 'status', 'gameMode', 'totalBill', 'customStake', 'splitMethod',
  'rematchStatus', 'rematchRequester', 'createdAt', 'tieResolution',
  'playerCount', 'rematchRoomId'
];

const playersToArray = (players) =>
  players ? Object.values(players).sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0)) : [];

const RoomService = {

  /** 🔍 ერთი ოთახის წაკითხვა; players დალაგებული მასივია. ვერ-მოძებნაზე null. */
  getRoom: async (roomId) => {
    try {
      const snapshot = await get(ref(db, dbPaths.room(roomId)));
      if (!snapshot.exists()) return null;
      const data = snapshot.val();
      return { ...data, players: playersToArray(data.players) };
    } catch (error) {
      captureError(error, 'room-get');
      return null;
    }
  },

  /** 🏠 ოთახის შექმნა. აბრუნებს roomId-ს. */
  createRoom: async (gameMode, totalBill = 0, customStake = '', splitMethod = 'standard') => {
    try {
      // 🔐 ჯერ ავტორიზაცია დასრულდეს — მკაცრი წესებით უავტორიზაციო ჩაწერა უარყოფილია
      await AuthService.getUid();
      const roomId = generateRoomCode();

      // ველები ინდივიდუალურად — მშობელ node-ზე write-უფლება წესებში არ არსებობს
      const updates = {
        [dbPaths.room(roomId) + '/id']: roomId,
        [dbPaths.room(roomId) + '/status']: 'waiting',
        [dbPaths.room(roomId) + '/gameMode']: gameMode,
        [dbPaths.room(roomId) + '/totalBill']: totalBill,
        [dbPaths.room(roomId) + '/customStake']: customStake,
        [dbPaths.room(roomId) + '/splitMethod']: splitMethod,
        [dbPaths.room(roomId) + '/rematchStatus']: 'none',
        // ⏰ სერვერის დრო — კლიენტების საათის აცდენა matchmaking-ის შედარებებს ვერ არევს
        [dbPaths.room(roomId) + '/createdAt']: serverTimestamp(),
        [dbPaths.room(roomId) + '/playerCount']: 0,
      };
      await update(ref(db), updates);
      return roomId;
    } catch (error) {
      captureError(error, 'room-create');
      throw error;
    }
  },

  /**
   * ➕ ოთახში შესვლა. Player node-ის გასაღები = uid (auth.uid).
   * Capacity ატომურად playerCount-ტრანზაქციით იცავს თავს — ორი ერთდროული join
   * ვერ გადააჭარბებს. შეცდომები კოდებით: ROOM_NOT_FOUND / GAME_IN_PROGRESS / ROOM_FULL.
   * აბრუნებს uid-ს.
   */
  joinRoom: async (roomId, playerName, stats = { wins: 0, gamesPlayed: 0 }, rank = 500, uid = null) => {
    try {
      await AuthService.getUid();
      if (!uid) throw new Error("ROOM_NOT_FOUND");

      const roomSnap = await get(ref(db, dbPaths.room(roomId)));
      if (!roomSnap.exists()) throw new Error("ROOM_NOT_FOUND");
      const roomData = roomSnap.val();
      const players = roomData.players || {};
      const capacity = capacityFor(roomData.gameMode);

      // ♻️ უკვე ოთახში ვართ (rematch/reconnect)
      if (players[uid]) {
        if (roomData.status === 'playing') {
          // შუა რაუნდში დაბრუნება — ქულა უნდა შენარჩუნდეს!
          await update(ref(db, dbPaths.player(roomId, uid)), { left: null });
        } else {
          await update(ref(db, dbPaths.player(roomId, uid)), {
            left: null,
            finished: null,
            score: 0,
            reaction: '',
          });
        }
        return uid;
      }

      if (roomData.status === 'playing') throw new Error("GAME_IN_PROGRESS");

      // ⚛️ ატომური დაშვება მრიცხველით — ორი ერთდროული join capacity-ს ვერ გადააჭარბებს.
      // (მთელი players node-ის ტრანზაქცია შეუძლებელია: per-player rules სხვის node-ს კრძალავს.)
      const admission = await runTransaction(ref(db, dbPaths.roomPlayerCount(roomId)), (count) => {
        const current = count || 0;
        if (current >= capacity) return; // undefined → abort → სავსეა
        return current + 1;
      });
      if (!admission.committed) throw new Error("ROOM_FULL");

      try {
        await set(ref(db, dbPaths.player(roomId, uid)), {
          id: uid,
          name: playerName,
          score: 0,
          reaction: '',
          wins: stats.wins || 0,
          gamesPlayed: stats.gamesPlayed || 0,
          joinedAt: Date.now(),
          rank: rank,
        });
      } catch (error) {
        // ჩაწერა ჩავარდა — დაკავებული ადგილი ვაბრუნებთ
        runTransaction(ref(db, dbPaths.roomPlayerCount(roomId)), (c) => Math.max(0, (c || 0) - 1)).catch(() => {});
        throw error;
      }

      // 🛡️ deleteRoomIfEmpty-ის race: მეტა-ველები ხომ არ წაიშალა სანამ ვწერდით?
      const statusSnap = await get(ref(db, dbPaths.roomStatus(roomId)));
      if (!statusSnap.exists()) {
        await remove(ref(db, dbPaths.player(roomId, uid)));
        runTransaction(ref(db, dbPaths.roomPlayerCount(roomId)), (c) => Math.max(0, (c || 0) - 1)).catch(() => {});
        throw new Error("ROOM_NOT_FOUND");
      }

      return uid;
    } catch (error) {
      captureError(error, 'room-join');
      throw error;
    }
  },

  /** 🎧 ოთახის ცვლილებების მოსმენა; callback იღებს { ...room, players: [] } ან null-ს. */
  listenToRoom: (roomId, callback) => {
    const roomRef = ref(db, dbPaths.room(roomId));
    const unsubscribe = onValue(roomRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        callback({ ...data, players: playersToArray(data.players) });
      } else {
        callback(null);
      }
    });
    return unsubscribe;
  },

  /** 👆 ქულის batch-მატება (ტრანზაქცია ყოველ ცალკეულ tap-ზე ძვირი იყო). */
  incrementScoreBy: async (roomId, uid, amount) => {
    if (!roomId || !uid || !amount) return;
    await runTransaction(ref(db, dbPaths.playerScore(roomId, uid)), (score) => (score || 0) + amount);
  },

  /** 🏁 "დავამთავრე" ნიშანი — results ამის მიხედვით ითვლის rank-ს. */
  markPlayerFinished: async (roomId, uid) => {
    if (!roomId || !uid) return;
    await update(ref(db, dbPaths.player(roomId, uid)), { finished: true });
  },

  /** 🚪 "წავედი" ნიშანი — არ ვშლით, რომ results-ის ცხრილი არ დაინგრეს. */
  markPlayerLeft: async (roomId, uid) => {
    if (!roomId || !uid) return;
    try {
      await update(ref(db, dbPaths.player(roomId, uid)), { left: true });
    } catch (error) {
      captureError(error, 'room-mark-left');
    }
  },

  /** 🎮 თამაშის დაწყებისას საკუთარი მდგომარეობის განულება (rules-ის გამო თითოეული თავისას შლის). */
  resetOwnState: async (roomId, uid) => {
    if (!roomId || !uid) return;
    try {
      // 🛡️ მხოლოდ არსებულ node-ზე — თორემ სხვის თამაშში მოხვედრილი კლიენტი
      // უსახელო ghost-ჩანაწერს შექმნიდა
      const snap = await get(ref(db, dbPaths.player(roomId, uid)));
      if (!snap.exists()) return;
      await update(ref(db, dbPaths.player(roomId, uid)), {
        score: 0,
        reaction: '',
        finished: null,
        left: null,
      });
    } catch (error) {
      captureError(error, 'room-reset-own');
    }
  },

  /** 🚪 ოთახის დატოვება — ჩანაწერი იშლება, ცარიელი ოთახიც. */
  leaveRoom: async (roomId, uid) => {
    if (!roomId || !uid) return;
    try {
      await remove(ref(db, dbPaths.player(roomId, uid)));
      await runTransaction(ref(db, dbPaths.roomPlayerCount(roomId)), (c) => Math.max(0, (c || 0) - 1));
      await RoomService.deleteRoomIfEmpty(roomId);
    } catch (error) {
      captureError(error, 'room-leave');
    }
  },

  /** 🔌 PRESENCE (ლობი): გათიშვისას სერვერი თვითონ გვშლის. აბრუნებს cancel-ს. */
  registerPresence: (roomId, uid) => {
    if (!roomId || !uid) return () => {};
    const disconnectHandler = onDisconnect(ref(db, dbPaths.player(roomId, uid)));
    disconnectHandler.remove().catch((error) => {
      captureError(error, 'presence-register');
    });
    return () => disconnectHandler.cancel().catch(() => {});
  },

  /** 🔌 PRESENCE (თამაში): გათიშვისას finished+left ეწერება (წაშლა ცხრილს დაანგრევდა). */
  registerGamePresence: (roomId, uid) => {
    if (!roomId || !uid) return () => {};
    const disconnectHandler = onDisconnect(ref(db, dbPaths.player(roomId, uid)));
    disconnectHandler.update({ finished: true, left: true }).catch((error) => {
      captureError(error, 'game-presence-register');
    });
    return () => disconnectHandler.cancel().catch(() => {});
  },

  /** 🔧 მრიცხველის შესწორება — onDisconnect-ის წაშლა playerCount-ს ვერ აკლებს (ჰოსტი იძახებს). */
  reconcilePlayerCount: async (roomId, actualCount) => {
    if (!roomId) return;
    try {
      await set(ref(db, dbPaths.roomPlayerCount(roomId)), Math.max(0, actualCount));
    } catch (error) {
      captureError(error, 'room-reconcile-count');
    }
  },

  /** 🗑️ ცარიელი waiting ოთახის წაშლა. წაშლას rules-იც იცავს: მეტა-ველების null
   *  მხოლოდ მაშინ გადის, როცა players ცარიელია — პარალელური join წაშლას ატომურად აბლოკავს. */
  deleteRoomIfEmpty: async (roomId) => {
    if (!roomId) return;
    try {
      const snapshot = await get(ref(db, dbPaths.room(roomId)));
      if (!snapshot.exists()) return;
      const room = snapshot.val();
      const count = room.players ? Object.keys(room.players).length : 0;
      if (count > 0 || room.status !== 'waiting') return;

      const updates = {};
      ROOM_FIELDS.forEach((field) => {
        updates[`${dbPaths.room(roomId)}/${field}`] = null;
      });
      await update(ref(db), updates);
    } catch (error) {
      captureError(error, 'room-delete-empty');
    }
  },

  updateRoomStatus: async (roomId, newStatus) => {
    await set(ref(db, dbPaths.roomStatus(roomId)), newStatus);
  },

  /** 😜 ემოჯი-რეაქცია საკუთარ node-ზე; 2.5წმ-ში თვითონვე იწმინდება. */
  sendReaction: async (roomId, uid, emoji) => {
    const playerRef = ref(db, dbPaths.player(roomId, uid));
    await update(playerRef, { reaction: emoji });
    setTimeout(() => {
      update(playerRef, { reaction: '' }).catch(() => {});
    }, 2500);
  },

  requestRematch: async (roomId, requesterUid) => {
    await update(ref(db, dbPaths.room(roomId)), {
      rematchStatus: 'requested',
      rematchRequester: requesterUid
    });
  },

  declineRematch: async (roomId) => {
    await update(ref(db, dbPaths.room(roomId)), {
      rematchStatus: 'declined'
    });
  },

  /** ↩️ საკუთარი რევანშ-მოთხოვნის გაუქმება (ლოდინში გაჭედვის საწინააღმდეგო). */
  cancelRematch: async (roomId) => {
    await update(ref(db, dbPaths.room(roomId)), {
      rematchStatus: 'none',
      rematchRequester: null
    });
  },

  /**
   * 🔄 რევანში ახალი ოთახით: ძველის გადაყენება სავსეა race-ებით (transient 'waiting'
   * ხშირად coalesce-დება, ghost-მოთამაშეები რჩება) — ამის ნაცვლად ახალი ოთახი იქმნება
   * და მისი კოდი ძველ ოთახში ეწერება; ორივე results-ეკრანი მას ხედავს და გადადის.
   */
  announceRematchRoom: async (oldRoomId, newRoomId) => {
    await update(ref(db, dbPaths.room(oldRoomId)), {
      rematchRoomId: newRoomId,
      rematchStatus: 'none',
      rematchRequester: null,
    });
  },

  /** 🏳️ ფრეზე დანებება — გამარჯვება მოწინააღმდეგეს გადაეცემა. */
  resolveTie: async (roomId, winnerUid) => {
    await update(ref(db, dbPaths.room(roomId)), {
      tieResolution: { winnerId: winnerUid, reason: 'surrender' }
    });
  }
};

export default RoomService;
