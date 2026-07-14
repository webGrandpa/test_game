// On web, we don't have interstitial ads.
// We return a dummy function so the app doesn't crash when calling it.
// ⚠️ onDone აუცილებლად უნდა გამოვიძახოთ — ნავიგაცია ამ callback-ზეა მიბმული.

export const useInterstitialAd = () => {
    const showInterstitialAd = (onDone) => {
        console.log('Interstitial Ad skipped on web.');
        if (onDone) onDone();
    };

    return { showInterstitialAd };
};
