import { useInterstitialAd } from '../hooks/useInterstitialAd';

export default function Game() {
  const { showInterstitialAd } = useInterstitialAd();

  // ... inside your timer logic ...
  if (timer === 0) {
      showInterstitialAd(); // Fire the ad
      router.push('/results/123'); // Navigate to results
  }
}