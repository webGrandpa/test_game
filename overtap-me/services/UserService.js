import AsyncStorage from '@react-native-async-storage/async-storage';
import RankService from './RankService';
import { AuthService } from './AuthService';
import { captureError } from './Monitoring';
import { STORAGE_KEYS } from '../constants/StorageKeys';

const EMPTY_STATS = { gamesPlayed: 0, wins: 0, losses: 0, bestScore: 0, totalTaps: 0 };

const generateUUID = () => {
    return 'user_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
};

// 🧷 სესიის განმავლობაში იდენტობა უცვლელი უნდა იყოს: თუ პირველი გამოძახება fallback-ID-ს
// დააბრუნებს (ოფლაინი) და მოგვიანებით auth გამოცოცხლდება, შუა თამაშში ID-ის გადართვა
// ოთახის ჩანაწერებს და rank-ის ქეშებს არევს. პირველი პასუხი "იჭედება" სესიის ბოლომდე.
let sessionUserId = null;
let userIdInFlight = null; // ორი ერთდროული პირველი გამოძახება ერთ იდენტობას იღებს

export const UserService = {

  /**
   * 🆔 მომხმარებლის ID — Firebase Anonymous Auth uid (წესებს მხოლოდ მისი დაცვა შეუძლია).
   * ძველი device-ID-დან rank/name ერთჯერადად მიგრირდება auth uid-ზე.
   * ოფლაინზე fallback: ლოკალური ID, რომ აპი მაინც მუშაობდეს.
   */
  getUserId: async () => {
    if (sessionUserId) return sessionUserId;
    if (userIdInFlight) return userIdInFlight;

    userIdInFlight = (async () => {
      const localId = await AsyncStorage.getItem(STORAGE_KEYS.DEVICE_USER_ID);
      const authUid = await AuthService.getUid();

      if (!authUid) {
        // 📴 ოფლაინ fallback — sessionUserId-ში განზრახ არ ვაქეშავთ:
        // auth რომ გამოცოცხლდეს, შემდეგმა გამოძახებამ ნამდვილი uid უნდა მიიღოს
        // (fallback-ით ონლაინ-ჩაწერები rules-ით ისედაც იკრძალება)
        if (localId) return localId;
        const generated = generateUUID();
        await AsyncStorage.setItem(STORAGE_KEYS.DEVICE_USER_ID, generated);
        return generated;
      }

      if (localId !== authUid) {
        // ♻️ ერთჯერადი მიგრაცია — ID მხოლოდ წარმატებაზე გადაიწერება,
        // ჩავარდნისას შემდეგ გაშვებაზე თავიდან ვცდით
        try {
          await RankService.migrateUser(localId, authUid);
          await AsyncStorage.setItem(STORAGE_KEYS.DEVICE_USER_ID, authUid);
        } catch (error) {
          captureError(error, 'user-migration');
        }
      }

      sessionUserId = authUid; // 🧷 მხოლოდ ნამდვილი auth uid იჭედება სესიაზე
      return authUid;
    })();

    try {
      return await userIdInFlight;
    } finally {
      userIdInFlight = null;
    }
  },

  /** 👤 სახელის წაკითხვა — აქამდე `getItem('userName') || 'Unknown'` 5 ადგილას იყო გაფანტული. */
  getUserName: async () => {
    try {
      return (await AsyncStorage.getItem(STORAGE_KEYS.USER_NAME)) || 'Unknown';
    } catch {
      return 'Unknown';
    }
  },

  /** 📊 ლოკალური სტატისტიკა ქსელური მოთხოვნების გარეშე. */
  getLocalStats: async () => {
    try {
      const statsJson = await AsyncStorage.getItem(STORAGE_KEYS.USER_STATS);
      return statsJson ? { ...EMPTY_STATS, ...JSON.parse(statsJson) } : EMPTY_STATS;
    } catch (error) {
      captureError(error, 'stats-read');
      return EMPTY_STATS;
    }
  },

  /** 👤 პროფილი: სახელი + ლოკალური სტატისტიკა + Firebase rank. */
  getProfile: async () => {
    try {
      const name = (await AsyncStorage.getItem(STORAGE_KEYS.USER_NAME)) || 'Player';
      const userId = await UserService.getUserId();

      // 🆕 Firebase-ში ჩუმი რეგისტრაცია + rank
      await RankService.initializeUser(userId, name);
      const rank = await RankService.getRank(userId);
      const stats = await UserService.getLocalStats();

      return { name, ...stats, rank };
    } catch (error) {
      captureError(error, 'profile-get');
      return null;
    }
  },

  /** 📝 სახელის შეცვლა — ლოკალურად + Firebase-ში (ლიდერბორდი იქიდან კითხულობს). */
  updateName: async (newName) => {
    await AsyncStorage.setItem(STORAGE_KEYS.USER_NAME, newName);
    try {
      const userId = await UserService.getUserId();
      await RankService.updateUserName(userId, newName);
    } catch (error) {
      captureError(error, 'name-sync');
    }
  },

  /** 📊 თამაშის შემდეგ ლოკალური სტატისტიკის განახლება. */
  updateStats: async (myScore, isWinner, gameMode) => {
    try {
      const current = await UserService.getLocalStats();

      const newStats = {
        gamesPlayed: current.gamesPlayed + 1,
        wins: isWinner ? current.wins + 1 : current.wins,
        losses: !isWinner ? current.losses + 1 : current.losses,
        bestScore: Math.max(current.bestScore, myScore),
        totalTaps: current.totalTaps + myScore
      };

      await AsyncStorage.setItem(STORAGE_KEYS.USER_STATS, JSON.stringify(newStats));
    } catch (error) {
      captureError(error, 'stats-update');
    }
  }
};
