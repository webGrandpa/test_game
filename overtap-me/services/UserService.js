import AsyncStorage from '@react-native-async-storage/async-storage';

const STATS_KEY = 'user_stats_v1';
const NAME_KEY = 'userName';

export const UserService = {
  // 1. Get current stats
  getProfile: async () => {
    try {
      const name = await AsyncStorage.getItem(NAME_KEY) || 'Player';
      const statsJson = await AsyncStorage.getItem(STATS_KEY);
      
      const stats = statsJson ? JSON.parse(statsJson) : {
        gamesPlayed: 0,
        wins: 0,
        losses: 0,
        bestScore: 0,
        totalTaps: 0,
      };

      // Calculate Average on the fly
      const averageTaps = stats.gamesPlayed > 0 
        ? Math.round(stats.totalTaps / stats.gamesPlayed) 
        : 0;

      return { name, ...stats, averageTaps };
    } catch (error) {
      console.error("Error getting profile:", error);
      return null;
    }
  },

  // 2. Update Name
  updateName: async (newName) => {
    await AsyncStorage.setItem(NAME_KEY, newName);
  },

  // 3. Update Stats (ONLY for Online Games)
  updateStats: async (myScore, isWinner, gameMode) => {
    // 🛑 STOP: If this is NOT an online game, do NOT record stats
    if (!gameMode || !gameMode.startsWith('online')) {
      console.log(`🔒 ${gameMode} match - Stats skipped.`);
      return; 
    }

    try {
      // Get 'raw' stats directly (without average calc) to update them
      const statsJson = await AsyncStorage.getItem(STATS_KEY);
      const current = statsJson ? JSON.parse(statsJson) : {
        gamesPlayed: 0, wins: 0, losses: 0, bestScore: 0, totalTaps: 0
      };
      
      const newStats = {
        gamesPlayed: current.gamesPlayed + 1,
        wins: isWinner ? current.wins + 1 : current.wins,
        losses: !isWinner ? current.losses + 1 : current.losses,
        bestScore: Math.max(current.bestScore, myScore), 
        totalTaps: current.totalTaps + myScore
      };

      await AsyncStorage.setItem(STATS_KEY, JSON.stringify(newStats));
      console.log("✅ Stats Updated (Online Match):", newStats);
    } catch (error) {
      console.error("Error updating stats:", error);
    }
  }
};