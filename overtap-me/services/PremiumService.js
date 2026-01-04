import AsyncStorage from '@react-native-async-storage/async-storage';

const PREMIUM_KEY = 'is_premium_user';

// Simple Event Emitter to update UI instantly
const listeners = new Set();

const PremiumService = {
  addListener: (callback) => {
    listeners.add(callback);
  },
  removeListener: (callback) => {
    listeners.delete(callback);
  },
  notifyListeners: (isPremium) => {
    listeners.forEach(cb => cb(isPremium));
  },

  isPremium: async () => {
    try {
      const value = await AsyncStorage.getItem(PREMIUM_KEY);
      return value === 'true';
    } catch (e) {
      return false;
    }
  },

  buyPremium: async () => {
    try {
      await AsyncStorage.setItem(PREMIUM_KEY, 'true');
      PremiumService.notifyListeners(true); // 🔔 Notify App
      return true;
    } catch (e) {
      return false;
    }
  },

  // 🛠️ DEV TOOL: Reset
  resetPremium: async () => {
    await AsyncStorage.removeItem(PREMIUM_KEY);
    PremiumService.notifyListeners(false); // 🔔 Notify App
  }
};

export default PremiumService;