import AsyncStorage from '@react-native-async-storage/async-storage';

const PREMIUM_KEY = 'is_premium_user';

const PremiumService = {
  // Check if user has bought "No Ads"
  isPremium: async () => {
    try {
      const value = await AsyncStorage.getItem(PREMIUM_KEY);
      // Returns true ONLY if the specific string 'true' is found
      return value === 'true';
    } catch (e) {
      console.error("Failed to check premium status:", e);
      return false; // Default to showing ads if check fails
    }
  },

  // Call this when they successfully pay
  buyPremium: async () => {
    try {
      await AsyncStorage.setItem(PREMIUM_KEY, 'true');
      console.log("👑 Premium Activated!");
      return true;
    } catch (e) {
      console.error("Failed to save premium status:", e);
      return false;
    }
  },

  // For testing: Reset to free version
  resetPremium: async () => {
    try {
      await AsyncStorage.removeItem(PREMIUM_KEY);
      console.log("❌ Premium Reset (Back to Free)");
      return true;
    } catch (e) {
      console.error("Failed to reset premium:", e);
      return false;
    }
  }
};

export default PremiumService;