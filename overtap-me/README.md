# Overtap Me 🎮

**Overtap Me** is a high-energy multiplayer tapping game where speed is everything! Challenge friends or match with players online in intense 1v1 Duels or 5-player Battle Royales.

## 🚀 Recent Updates (Jan 6, 2026)

### ✨ New Features

- **Ranked Mode & Stats**:
  - Players now have a persistent Rank (Elo-style) and Win Rate.
  - Lobby displays opponent stats before the match starts.
- **VS Screen**:
  - Added a dramatic "Versus" screen during the 3-second countdown.
  - Shows matchups, ranks, and player names before the action begins.
- **Ranked Results**:
  - Detailed post-match breakdown with Rank Changes (`+25`, `-15`, etc.).
  - **Tie Handling**: Online matches now award split points for draws (+10 Duel, +40 Royale).
  - **Private Match Tie Breaker**: Added "Rematch" ⚔️ and "Give Up" 🏳️ options for private
    stalemates.
- **Global Leaderboard** 🏆:
  - New screen showing Top 100 players.
  - Highlights current user in blue.
  - Gold, Silver, and Bronze badges for the Top 3.
- **Revenge / Rematch System** ⚔️:
  - Players in 1v1 modes can instantly request a rematch.
  - Opponents receive a challenge popup to Accept or Decline.
  - Smart logic ensures only the loser can offer revenge, and only the winner sees the challenge.
- **Private Duel Punishment** 📝:
  - In private 1v1 duels, the results screen now displays the loser's "punishment" (the custom stake entered during creation).
  - e.g., "Goga HAS TO: Buy Dinner".

### 🔥 Firebase Configuration Requirements

To ensure the **Leaderboard** and **Matchmaking** work correctly, the following Index Rules must be applied in the Firebase Console:

```json
{
  "rules": {
    ".read": true,
    ".write": true,
    "rooms": {
      ".indexOn": ["createdAt"]
    },
    "users": {
      ".indexOn": ["rank"]
    }
  }
}
```

### 🛠️ Codebase Refactoring

- **Modular Architecture**: Split large screens into smaller, reusable components:
  - `components/results/BillReceipt.js`: Dedicated UI for the Bill Split mode.
  - `components/results/RankedResultsTable.js`: Clean table for game scores.
  - `components/game/VSScreen.js`: Isolated the pre-game countdown UI.
  - `components/create/ModeCard.js`: Reusable selection cards for the Create screen.
- **Utilities**: Extracted logic to `utils/ResultUtils.js` for better separation of concerns.

## 🕹️ Game Modes

1.  **Online Duel (1v1)**: Ranked matchmaking. Win to climb the leaderboard!
2.  **Online Royale**: 5-player chaos. Last one standing takes the glory.
3.  **Private Duel**: Challenge a specific friend via Room Code.
4.  **Party Mode**: Group fun for everyone.
5.  **Bill Split**: The loser pays the dinner bill! (Includes "Weighted Split", "Winner Free", and "Loser Pays All" options).

## 📱 Tech Stack

- **Frontend**: React Native (Expo)
- **Backend**: Firebase Realtime Database
- **Build**: EAS Build (Android APK)
