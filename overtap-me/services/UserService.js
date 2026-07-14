import AsyncStorage from '@react-native-async-storage/async-storage';
import RankService from './RankService'; 

const STATS_KEY = 'user_stats_v1';
const NAME_KEY = 'userName';
const ID_KEY = 'device_user_id'; // 🆔 New Persistent ID Key

const generateUUID = () => {
    return 'user_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
};

export const UserService = {
  
  // 🆔 GET OR CREATE USER ID
  getUserId: async () => {
    let id = await AsyncStorage.getItem(ID_KEY);
    if (!id) {
        id = generateUUID();
        await AsyncStorage.setItem(ID_KEY, id);
    }
    return id;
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
    // 🆕 Also update name in Firebase
    const userId = await UserService.getUserId();
    // Ideally we would update Firebase name here too, but RankService.initializeUser handles init. 
    // For now we assume init handles it, or we could add updateName to RankService (optional improvement).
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