# test_game

testing can i make game or not

feat: complete multiplayer logic with Duel, Party & Bill Split modes

Major update delivering the core MVP functionality:

-   Added 'Create Room' screen with 3 modes: Duel (1v1), Party (Unlimited), and Bill Split.
-   Implemented 'Bill Split' math logic using linear inverse weighting (fair split).
-   Secured Lobby logic:
    -   Enforced player limits (Duel = max 2).
    -   Added 'Host Only' start button authority.
    -   Fixed 'Zombie' listener bugs to prevent unwanted navigation.
    -   Fixed race condition where 3rd player could spectate a Duel.
-   Added 3-2-1 Countdown before game start.
-   Polished UI:
    -   Added keyboard dismissal on submit.
    -   Added Host crown icon 👑.
    -   Added Bill Amount badge in Lobby.
-   Fixed Web/Mobile dependency warnings.

# ⚡ Overtap Me

A chaotic, high-energy multiplayer tapping game built with **React Native** & **Expo**.
Compete in 1v1 duels, massive 10-player Royales, or settle dinner bills with the "Bill Split" mode.

## 🚀 Features

-   **Game Modes:**
    -   ⚔️ **1v1 Duel:** Quick private battles.
    -   🏆 **Royale:** 10-player chaos (Online Matchmaking).
    -   🎉 **Party:** Large group private rooms (30+ players).
    -   🧾 **Bill Split:** The loser pays the bill!
-   **"Juicy" UI:** Custom "God Mode" cartoon aesthetics, 3D glossy buttons, and dynamic backgrounds.
-   **Real-time Multiplayer:** Powered by Firebase Realtime Database.
-   **Reactions:** Send visual taunts (Snail 🐌, Laugh 😂) during gameplay.
-   **Career Stats:** Track your best taps, wins, and average speed with visual trading cards.
-   **Monetization Ready:** Google Mobile Ads integrated (Safe Mode for Expo Go).

## 🛠️ Tech Stack

-   **Framework:** React Native / Expo (SDK 54)
-   **Backend:** Firebase Realtime Database
-   **Styling:** Custom "Cartoon" components, `Titan One` Google Font.
-   **Assets:** AI-generated 3D glossy icons & custom sound effects.

## 📦 Installation

1.  **Clone the repository**

    ```bash
    git clone [https://github.com/YOUR_USERNAME/overtap-me.git](https://github.com/YOUR_USERNAME/overtap-me.git)
    cd overtap-me
    ```

2.  **Install Dependencies**
    _(Note: We use `--legacy-peer-deps` to resolve React 19/18 conflicts)_

    ```bash
    npm install --legacy-peer-deps
    ```

3.  **Setup Environment**

    -   Ensure you have your `google-services.json` (Android) and `GoogleService-Info.plist` (iOS) in the root folder for Firebase.

4.  **Run the App**
    ```bash
    npx expo start -c
    ```

## 🎨 Asset Attribution

-   **Fonts:** [Titan One](https://fonts.google.com/specimen/Titan+One)
-   **Icons & Backgrounds:** Custom generated 3D assets.
-   **Sounds:** Custom arcade sound effects.

## 📱 Development Notes

-   **Ads:** AdMob is currently running in "Safe Mode" to prevent crashes in Expo Go. To test real ads, create a Development Build.
-   **Fonts:** If fonts don't load, run `npx expo install expo-font @expo-google-fonts/titan-one`.

---

_v1.0.0 - Production Ready_

RELEASE v1.0: Production Launch with Smart Bill Split, Ads, and God Mode UI

🚀 MAJOR FEATURES:

-   **Smart Bill Split:** Implemented 'Inverse Weight' algorithm in Results Screen. High taps = low payment; Low taps = high payment.
-   **AdMob Integration:** Added Banner Ads (ScreenWrapper) and Interstitial Ads (on Exit). Configured 'app.json' with production permissions.
-   **Reaction System:** Users can now send visual taunts (Snail, Laugh) during gameplay.

🎨 UI/UX OVERHAUL ("God Mode"):

-   **Universal Background:** Switched to static 'bg_universal' to prevent screen flickering during mode selection.
-   **Mode Loader:** Added 'ModeLoader' component to show high-quality art cards while rooms are creating.
-   **Receipt View:** Designed a realistic 'Dinner Bill' receipt UI for result breakdown.
-   **Titan One Font:** Applied global cartoon font to all headers, inputs, and stats.
-   **Assets:** Integrated 3D glossy icons for Modes, Stats, and Reactions.

🐛 BUG FIXES & REFINEMENTS:

-   **RoomService:** Added missing 'getRoom()' method to fix empty Results screen.
-   **Create Room:** Fixed re-render/flicker issue by moving 'ModeCard' component outside main function.
-   **Profile:** Fixed layout jump on 'Edit Name' button; added fixed heights.
-   **Navigation:** Added 'Back to Menu' / 'Leave Room' buttons to Join, Lobby, and Result screens.
-   **Data Safety:** Added 'Object.values' checks to prevent crashes when Firebase returns objects instead of arrays.

⚙️ CONFIG:

-   Updated 'app.json' with unique bundle ID and package name.
-   Resolved 'expo-splash-screen' dependency conflicts.
