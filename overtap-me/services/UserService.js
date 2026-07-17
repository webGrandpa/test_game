import AsyncStorage from '@react-native-async-storage/async-storage';
import RankService from './RankService';
import { AuthService } from './AuthService';
import { captureError } from './Monitoring';

const STATS_KEY = 'user_stats_v1';
const NAME_KEY = 'userName';
const ID_KEY = 'device_user_id'; // 🆔 New Persistent ID Key

const generateUUID = () => {
    return 'user_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
};

// 🧷 სესიის განმავლობაში იდენტობა უცვლელი უნდა იყოს: თუ პირველი გამოძახება fallback-ID-ს
// დააბრუნებს (ოფლაინი) და მოგვიანებით auth გამოცოცხლდება, შუა თამაშში ID-ის გადართვა
// ოთახის dedupe-ს და rank-ის ქეშებს არევს. პირველი პასუხი "იჭედება" სესიის ბოლომდე.
let sessionUserId = null;

export const UserService = {

  // 🆔 GET USER ID — 🔐 Firebase Anonymous Auth uid (წესებს მხოლოდ მისი დაცვა შეუძლია).
  // ძველი device-ID-დან rank/name ერთჯერადად მიგრირდება auth uid-ზე.
  // ოფლაინზე fallback: ძველი ლოკალური ID, რომ აპი მაინც მუშაობდეს.
  getUserId: async () => {
    if (sessionUserId) return sessionUserId;

    const localId = await AsyncStorage.getItem(ID_KEY);
    const authUid = await AuthService.getUid();

    if (!authUid) {
      // 📴 ოფლაინ fallback — sessionUserId-ში ვინახავთ, რომ სესიაში აღარ შეიცვალოს
      if (localId) {
        sessionUserId = localId;
        return localId;
      }
      const generated = generateUUID();
      await AsyncStorage.setItem(ID_KEY, generated);
      sessionUserId = generated;
      return generated;
    }

    if (localId !== authUid) {
      // ♻️ ერთჯერადი მიგრაცია ძველი იდენტობიდან.
      // ID_KEY მხოლოდ წარმატებულ მიგრაციაზე გადაიწერება — ჩავარდნისას შემდეგ
      // გაშვებაზე თავიდან ვცდით (თორემ ძველი rank სამუდამოდ დაიკარგებოდა).
      try {
        await RankService.migrateUser(localId, authUid);
        await AsyncStorage.setItem(ID_KEY, authUid);
      } catch (error) {
        captureError(error, 'user-migration');
      }
    }

    sessionUserId = authUid;
    return authUid;
  },

  // 📊 ლოკალური სტატისტიკა ქსელური მოთხოვნების გარეშე (ლობის ბარათებისთვის)
  getLocalStats: async () => {
    const empty = { gamesPlayed: 0, wins: 0, losses: 0, bestScore: 0, totalTaps: 0 };
    try {
      const statsJson = await AsyncStorage.getItem(STATS_KEY);
      return statsJson ? { ...empty, ...JSON.parse(statsJson) } : empty;
    } catch (error) {
      console.warn("Error reading local stats:", error);
      return empty;
    }
  },

  // 1. Get current stats
  getProfile: async () => {
    try {
      const name = await AsyncStorage.getItem(NAME_KEY) || 'Player';
      const userId = await UserService.getUserId(); // Ensure ID exists
      
      // 🆕 SYNC USER TO FIREBASE (Silent Login)
      await RankService.initializeUser(userId, name);
      
      // 🆕 GET RANK
      const rank = await RankService.getRank(userId);


      const stats = await UserService.getLocalStats();

      return { name, ...stats, rank }; // 👈 Return Rank instead of avg logic if needed, or both
    } catch (error) {
      console.error("Error getting profile:", error);
      return null;
    }
  },

  updateName: async (newName) => {
    await AsyncStorage.setItem(NAME_KEY, newName);
    // 🆕 Firebase-შიც განვაახლოთ — ლიდერბორდი users/{uid}/name-ს კითხულობს.
    // ოფლაინზე რომ ჩავარდეს, ლოკალურად მაინც შენახულია (შემდეგ შეცვლაზე დასინქდება).
    try {
      const userId = await UserService.getUserId();
      await RankService.updateUserName(userId, newName);
    } catch (error) {
      console.warn("Name sync to Firebase failed:", error);
    }
  },

  updateStats: async (myScore, isWinner, gameMode) => {
    // 🛑 Standard Stats Logic (Local)
    try {
      const current = await UserService.getLocalStats();
      
      const newStats = {
        gamesPlayed: current.gamesPlayed + 1,
        wins: isWinner ? current.wins + 1 : current.wins,
        losses: !isWinner ? current.losses + 1 : current.losses,
        bestScore: Math.max(current.bestScore, myScore), 
        totalTaps: current.totalTaps + myScore
      };

      await AsyncStorage.setItem(STATS_KEY, JSON.stringify(newStats));
      console.log("✅ Local Stats Updated:", newStats);
    } catch (error) {
      console.error("Error updating stats:", error);
    }
  }
};