// 🛡️ SAFE MODE: No imports from 'react-native-google-mobile-ads' to prevent crashes.

export function useInterstitialAd() {
  // This is a dummy function that does nothing, so your code keeps working.
  const showInterstitialAd = () => {
    console.log("SAFE MODE: Interstitial Ad would show here in the real app.");
  };

  return { 
    showInterstitialAd, 
    isAdLoaded: true // Pretend it's always loaded so logic doesn't break
  };
}