import AsyncStorage from '@react-native-async-storage/async-storage';

const PREMIUM_KEY = 'is_premium_user';
const PRODUCT_ID = 'overtap_remove_ads'; // Must match App Store Connect / Google Play Console

// Simple Event Emitter to update UI instantly
const listeners = new Set();

// ---------- IAP Module (graceful fallback for Expo Go) ----------
let IAP = null;
try {
  IAP = require('react-native-iap');
} catch (e) {
  console.log('react-native-iap not available (Expo Go detected)');
}

// ---------- Purchase listener subscription ----------
let purchaseUpdateSubscription = null;
let purchaseErrorSubscription = null;

const PremiumService = {
  // ────────── Listeners ──────────
  addListener: (callback) => {
    listeners.add(callback);
  },
  removeListener: (callback) => {
    listeners.delete(callback);
  },
  notifyListeners: (isPremium) => {
    listeners.forEach(cb => cb(isPremium));
  },

  // ────────── Check Premium (local cache) ──────────
  isPremium: async () => {
    try {
      const value = await AsyncStorage.getItem(PREMIUM_KEY);
      return value === 'true';
    } catch (e) {
      return false;
    }
  },

  // ────────── Initialize IAP Connection ──────────
  initIAP: async () => {
    if (!IAP) {
      console.log('IAP: Module not available, skipping init');
      return false;
    }

    try {
      await IAP.initConnection();
      console.log('IAP: Connection established');

      // Load available products (validates that our product ID exists in the store)
      const products = await IAP.getProducts({ skus: [PRODUCT_ID] });
      console.log('IAP: Available products:', products.length);

      // Listen for successful purchases
      purchaseUpdateSubscription = IAP.purchaseUpdatedListener(async (purchase) => {
        console.log('IAP: Purchase update received', purchase.productId);

        if (purchase.productId === PRODUCT_ID) {
          // Validate & finish the transaction
          try {
            // For non-consumable (remove ads), finish the transaction
            await IAP.finishTransaction({ purchase, isConsumable: false });

            // Grant premium locally
            await AsyncStorage.setItem(PREMIUM_KEY, 'true');
            PremiumService.notifyListeners(true);
            console.log('IAP: Premium granted successfully');
          } catch (finishErr) {
            console.error('IAP: Error finishing transaction', finishErr);
          }
        }
      });

      // Listen for purchase errors
      purchaseErrorSubscription = IAP.purchaseErrorListener((error) => {
        console.log('IAP: Purchase error', error.code, error.message);
      });

      return true;
    } catch (err) {
      console.error('IAP: Failed to initialize', err);
      return false;
    }
  },

  // ────────── Buy Premium (triggers real IAP) ──────────
  buyPremium: async () => {
    if (!IAP) {
      console.log('IAP: Module not available, cannot purchase');
      return false;
    }

    try {
      // This opens the native App Store / Google Play purchase dialog
      await IAP.requestPurchase({ sku: PRODUCT_ID });
      // The actual granting happens in purchaseUpdatedListener above
      return true;
    } catch (err) {
      console.error('IAP: Purchase request failed', err);
      return false;
    }
  },

  // ────────── Restore Purchases ──────────
  restorePurchases: async () => {
    if (!IAP) {
      console.log('IAP: Module not available, cannot restore');
      return false;
    }

    try {
      const purchases = await IAP.getAvailablePurchases();
      console.log('IAP: Found', purchases.length, 'past purchases');

      const hasPremium = purchases.some(p => p.productId === PRODUCT_ID);

      if (hasPremium) {
        await AsyncStorage.setItem(PREMIUM_KEY, 'true');
        PremiumService.notifyListeners(true);
        return true;
      }

      return false;
    } catch (err) {
      console.error('IAP: Restore failed', err);
      return false;
    }
  },

  // ────────── Cleanup (call on app unmount) ──────────
  endIAP: () => {
    if (purchaseUpdateSubscription) {
      purchaseUpdateSubscription.remove();
      purchaseUpdateSubscription = null;
    }
    if (purchaseErrorSubscription) {
      purchaseErrorSubscription.remove();
      purchaseErrorSubscription = null;
    }
    if (IAP) {
      IAP.endConnection();
    }
  },

  // 🛠️ DEV TOOL: Reset (only works in dev mode)
  resetPremium: async () => {
    if (__DEV__) {
      await AsyncStorage.removeItem(PREMIUM_KEY);
      PremiumService.notifyListeners(false);
    }
  }
};

export default PremiumService;