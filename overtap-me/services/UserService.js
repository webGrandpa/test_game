import AsyncStorage from '@react-native-async-storage/async-storage';

const STATS_KEY = 'user_stats_v1';
const NAME_KEY = 'userName';

export const UserService = {
  // 1. Get current stats (or defaults if new user)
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
        ? (stats.totalTaps / stats.gamesPlayed).toFixed(0) 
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

  // 3. Update Stats after a game
  updateStats: async (myScore, isWinner) => {
    try {
      const current = await UserService.getProfile();
      
      const newStats = {
        gamesPlayed: current.gamesPlayed + 1,
        wins: isWinner ? current.wins + 1 : current.wins,
        losses: !isWinner ? current.losses + 1 : current.losses,
        bestScore: Math.max(current.bestScore, myScore), // Keep the highest
        totalTaps: current.totalTaps + myScore
      };

      // Save only the raw numbers (not the calculated name/avg)
      await AsyncStorage.setItem(STATS_KEY, JSON.stringify(newStats));
      console.log("Stats Updated:", newStats);
    } catch (error) {
      console.error("Error updating stats:", error);
    }
  }
};