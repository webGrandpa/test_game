import AsyncStorage from '@react-native-async-storage/async-storage';

const PREMIUM_KEY = 'is_premium_user';

export default {
  // Check if user has bought "No Ads"
  isPremium: async () => {
    try {
      const value = await AsyncStorage.getItem(PREMIUM_KEY);
      return value === 'true';
    } catch (e) {
      return false;
    }
  },

  // Call this when they successfully pay
  buyPremium: async () => {
    try {
      await AsyncStorage.setItem(PREMIUM_KEY, 'true');
      return true;
    } catch (e) {
      return false;
    }
  },

  // For testing: Reset to free version
  resetPremium: async () => {
    await AsyncStorage.removeItem(PREMIUM_KEY);
  }
};