import { db } from "../firebaseConfig";
import { ref, get, update, runTransaction, query, orderByChild, limitToLast } from "firebase/database";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { captureError } from './Monitoring';
import { dbPaths } from './dbPaths';
import { rankKey } from '../constants/StorageKeys';

const INITIAL_RANK = 500;
const MAX_RANK = 100000; // rules-ის ჭერს უნდა ემთხვეოდეს
const LEADERBOARD_SIZE = 100;

const RankService = {

  /** 🏆 რანკის წაკითხვა: Firebase → ლოკალური ქეში → საწყისი 500. */
  getRank: async (userId) => {
    if (!userId) return INITIAL_RANK;

    try {
      const snapshot = await get(ref(db, dbPaths.userRank(userId)));
      if (snapshot.exists()) {
        const rank = snapshot.val();
        // ქეშში fire-and-forget — დისკზე ჩაწერამ პასუხი არ დააყოვნოს
        AsyncStorage.setItem(rankKey(userId), rank.toString()).catch(() => {});
        return rank;
      }

      const local = await AsyncStorage.getItem(rankKey(userId));
      return local ? parseInt(local, 10) : INITIAL_RANK;

    } catch (error) {
      captureError(error, 'rank-get');
      const local = await AsyncStorage.getItem(rankKey(userId));
      return local ? parseInt(local, 10) : INITIAL_RANK;
    }
  },

  /**
   * რანკი მხოლოდ მაშინ, თუ მომხმარებელი რეალურად არსებობს Firebase-ში —
   * ლიდერბორდის "You" რიგისთვის, რომ ახალბედას გამოგონილი 500 არ ვაჩვენოთ.
   */
  getRankIfExists: async (userId) => {
    if (!userId) return null;
    try {
      const snapshot = await get(ref(db, dbPaths.userRank(userId)));
      return snapshot.exists() ? snapshot.val() : null;
    } catch {
      return null;
    }
  },

  /** 🏆 რანკის ატომური ცვლილება (Firebase + ლოკალური ქეში). აბრუნებს ახალ მნიშვნელობას. */
  updateRank: async (userId, pointsChange) => {
    if (!userId) return;

    try {
      await runTransaction(ref(db, dbPaths.userRank(userId)), (currentRank) => {
        const rank = currentRank || INITIAL_RANK;
        return Math.min(MAX_RANK, Math.max(0, rank + pointsChange)); // rules-ის [0,100000] ფარგლებში
      });

      const snapshot = await get(ref(db, dbPaths.userRank(userId)));
      const newRank = snapshot.val();
      await AsyncStorage.setItem(rankKey(userId), newRank.toString());
      return newRank;

    } catch (error) {
      captureError(error, 'rank-update');
    }
  },

  /**
   * 📝 სახელის განახლება Firebase-ში — ლიდერბორდი აქედან კითხულობს,
   * ამიტომ პროფილში შეცვლისას აქაც უნდა აისახოს.
   */
  updateUserName: async (userId, name) => {
    if (!userId || !name) return;
    await update(ref(db, dbPaths.user(userId)), { name });
  },

  /**
   * ♻️ ერთჯერადი მიგრაცია: ძველი device-ID-ის ჩანაწერი (rank/name) auth uid-ზე გადმოაქვს.
   * ძველი ჩანაწერი რჩება (მკაცრი წესებით მისი წაშლა ვეღარ ხერხდება) — მისაღები დანაკარგია.
   */
  migrateUser: async (oldUserId, newUserId) => {
    if (!oldUserId || !newUserId || oldUserId === newUserId) return;

    const newRef = ref(db, dbPaths.user(newUserId));
    const [oldSnap, newSnap] = await Promise.all([
      get(ref(db, dbPaths.user(oldUserId))),
      get(newRef),
    ]);
    if (!oldSnap.exists() || newSnap.exists()) return; // გადმოსატანი არაფერია ან უკვე მიგრირებულია

    const old = oldSnap.val();
    // 🛡️ ძველი მნიშვნელობები rules-ის ვალიდაციას უნდა ჯდებოდეს, თორემ მთელი update უარყოფილია
    const migrated = {
      rank: typeof old.rank === 'number' ? Math.min(MAX_RANK, Math.max(0, old.rank)) : INITIAL_RANK,
      createdAt: old.createdAt || Date.now(),
      migratedFrom: oldUserId,
    };
    if (old.name) migrated.name = String(old.name).slice(0, 30);
    await update(newRef, migrated);

    const localRank = await AsyncStorage.getItem(rankKey(oldUserId));
    if (localRank) await AsyncStorage.setItem(rankKey(newUserId), localRank);
  },

  /** 🆕 მომხმარებლის ჩანაწერის შექმნა Firebase-ში (მხოლოდ პირველად). */
  initializeUser: async (userId, name) => {
    try {
      const userRef = ref(db, dbPaths.user(userId));
      const snapshot = await get(userRef);

      if (!snapshot.exists()) {
        await update(userRef, {
          name: name,
          rank: INITIAL_RANK,
          createdAt: Date.now()
        });
      }
    } catch (error) {
      captureError(error, 'user-init');
    }
  },

  /** 🌍 გლობალური ლიდერბორდი (ტოპ 100, კლებადობით). */
  getGlobalLeaderboard: async () => {
    try {
      const q = query(ref(db, dbPaths.users()), orderByChild('rank'), limitToLast(LEADERBOARD_SIZE));
      const snapshot = await get(q);
      if (!snapshot.exists()) return [];

      const leaderboard = [];
      snapshot.forEach((child) => {
        const val = child.val();
        leaderboard.push({
          id: child.key,
          ...val,
          name: val.name || `Player #${child.key.substring(0, 6).toUpperCase()}`,
        });
      });

      // Firebase ზრდადობით აბრუნებს — გვინდა მაღალი ჯერ
      return leaderboard.reverse();

    } catch (error) {
      captureError(error, 'leaderboard-get');
      return [];
    }
  }
};

export default RankService;
