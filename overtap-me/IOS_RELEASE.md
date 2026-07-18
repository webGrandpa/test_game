# iOS-ზე გამოშვების გზამკვლევი

კოდი iOS-ისთვის მზადაა (guard-ები დგას; placeholder ad-ID-ებზე რეკლამა უბრალოდ არ ჩაირთვება
და აპი არ გაითიშება). გამოსაშვებად საჭირო ნაბიჯები:

## 1. Apple Developer ანგარიში
- [developer.apple.com](https://developer.apple.com) — $99/წელი.
- App Store Connect-ში აპის შექმნა bundle ID-ით: `com.giorgikhiladze.overtapme` (უკვე ზის app.json-ში).

## 2. AdMob iOS
- AdMob Console → Apps → Add App → iOS (App ID უკვე გაქვს: `ca-app-pub-1432526590927242~2105145854`).
- შექმენი iOS-ის Banner და Interstitial ad unit-ები.
- ჩასვი ID-ები `services/AdConfig.js`-ში `YOUR_IOS_BANNER_AD_UNIT_ID` / `YOUR_IOS_INTERSTITIAL_AD_UNIT_ID`-ის ნაცვლად.

## 3. Build
```bash
eas build --profile production --platform ios
```
- პირველ ჯერზე EAS credentials-ს თავად შექმნის (Apple ID-ით შესვლა დაგჭირდება).
- ios/ ფოლდერი პროექტში არ არის — EAS ავტომატურად აწყობს prebuild-ით (app.json-ის
  პლაგინები iOS-ზე იმუშავებს, მ.შ. ads-პლაგინი App ID-ს ჩასვამს).

## 4. App Store მოთხოვნები
- App Privacy კითხვარი App Store Connect-ში: Device ID (რეკლამა), Gameplay Content.
- ATT (App Tracking Transparency): `NSUserTrackingUsageDescription` უკვე ზის app.json-ში;
  UMP consent flow-ც კოდშია — მოთხოვნები დაფარულია.
- Privacy Policy URL: https://webgrandpa.github.io/Overtap_Me/privacy.html

## 5. შენიშვნები
- `expo-audio`-ს iOS-ზე დამატებითი კონფიგი არ სჭირდება (მიკროფონი გამორთულია).
- Sentry: იგივე EXPO_PUBLIC_SENTRY_DSN env-ცვლადი მუშაობს.
- ტესტირება: `eas build --profile preview --platform ios` → TestFlight.
