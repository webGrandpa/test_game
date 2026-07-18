// Learn more: https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// 🔥 Firebase JS SDK + Metro package exports = "Component auth has not been registered yet"
// კრაში სტარტზე: exports-რეზოლუციით firebase-ის ESM და CJS build-ები ერთდროულად
// იტვირთება და auth-კომპონენტი სხვა რეესტრში რეგისტრირდება, ვიდრე initializeApp ეძებს.
// exports-ის გამორთვით Metro კლასიკურ ველებზე გადადის ('react-native' → @firebase/auth
// -ის RN build ერთიანად) — Firebase-ის ოფიციალურად რეკომენდებული გამოსავალი Expo-ზე.
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
