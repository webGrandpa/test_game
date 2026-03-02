// On web, we don't have interstitial ads.
// We return a dummy function so the app doesn't crash when calling it.

export const useInterstitialAd = () => {
    const showInterstitialAd = () => {
        console.log('Interstitial Ad skipped on web.');
    };

    return { showInterstitialAd };
};
