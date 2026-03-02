import { db } from "../firebaseConfig";
import { ref, get, update, runTransaction, query, orderByChild, limitToLast } from "firebase/database";
import AsyncStorage from '@react-native-async-storage/async-storage';

const INITIAL_RANK = 500;

const RankService = {
  
  // 1. Get Rank (Firebase -> Local Fallback -> Default)
  getRank: async (userId) => {
    if (!userId) return INITIAL_RANK;

    try {
      // Try Firebase First
      const snapshot = await get(ref(db, `users/${userId}/rank`));
      if (snapshot.exists()) {
        const rank = snapshot.val();
        // Sync to local just in case
        await AsyncStorage.setItem(`rank_${userId}`, rank.toString());
        return rank;
      }
      
      // Fallback: Check Local Storage
      const local = await AsyncStorage.getItem(`rank_${userId}`);
      return local ? parseInt(local) : INITIAL_RANK;

    } catch (error) {
      console.warn("Rank Fetch Error, utilizing local fallback:", error);
      const local = await AsyncStorage.getItem(`rank_${userId}`);
      return local ? parseInt(local) : INITIAL_RANK;
    }
  },

  // 2. Update Rank (Firebase + Local)
  updateRank: async (userId, pointsChange) => {
    if (!userId) return;

    const userRef = ref(db, `users/${userId}`);
    
    try {
      // Atomic Update in Firebase
      await runTransaction(ref(db, `users/${userId}/rank`), (currentRank) => {
        // If null (doesn't exist yet), assume INITIAL_RANK
        const r = currentRank || INITIAL_RANK;
        // Don't go below 0
        return Math.max(0, r + pointsChange);
      });

      // Get new value to sync local
      const snapshot = await get(ref(db, `users/${userId}/rank`));
      const newRank = snapshot.val();
      
      await AsyncStorage.setItem(`rank_${userId}`, newRank.toString());
      console.log(`✅ Rank Updated: ${newRank} (${pointsChange > 0 ? '+' : ''}${pointsChange})`);
      
      return newRank;

    } catch (error) {
      console.error("Rank Update Failed:", error);
      // Optimistic Local Update could happen here, but for now we just log
    }
  },

  // 3. Initialize User in Firebase (Access from UserService)
  initializeUser: async (userId, name) => {
    try {
      const userRef = ref(db, `users/${userId}`);
      const snapshot = await get(userRef);

      if (!snapshot.exists()) {
        await update(userRef, {
            name: name,
            rank: INITIAL_RANK,
            createdAt: Date.now()
        });
        console.log("🆕 User Initialized in Firebase:", userId);
      }
    } catch (e) {
      console.error("User Init Error:", e);
    }
  },
  // 4. 🌍 Get Global Leaderboard (Top 100)
  getGlobalLeaderboard: async () => {
    try {
      const usersRef = ref(db, 'users');
      // Firebase sorts ASCENDING. We want HIGHEST first.
      // So we get the last 100 items (highest ranks)
      const q = query(usersRef, orderByChild('rank'), limitToLast(100));
      
      const snapshot = await get(q);
      if (!snapshot.exists()) return [];

      const leaderboard = [];
      snapshot.forEach((child) => {
          const val = child.val();
          let displayName = val.name;
          
          // 🏷️ Default Name Logic
          if (!displayName) {
             const shortId = child.key.substring(0, 6).toUpperCase();
             displayName = `Player #${shortId}`;
          }

          leaderboard.push({
              id: child.key,
              ...val,
              name: displayName
          });
      });

      // Reverse to show Highest -> Lowest
      return leaderboard.reverse(); 

    } catch (error) {
      console.error("Leaderboard Error:", error);
      return [];
    }
  }
};

export default RankService;
