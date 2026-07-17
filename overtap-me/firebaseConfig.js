// Import the functions you need from the SDKs you need
import { Platform } from "react-native";
import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
// ⚠️ auth-ის იმპორტები '@firebase/auth'-დან და არა 'firebase/auth'-დან:
// 'firebase/auth'-ის exports-მეპს react-native პირობა არ აქვს და Metro browser build-ს
// იღებს, სადაც getReactNativePersistence საერთოდ არ არსებობს (სტარტზე კრაში).
// '@firebase/auth'-ს კი აქვს react-native პირობა → სწორი RN build.
import { initializeAuth, getAuth, getReactNativePersistence } from "@firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
// import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCrFobeCX1viuE9x4rI5gbhLne09xXefCo",
  authDomain: "overtap-me.firebaseapp.com",
  projectId: "overtap-me",
  storageBucket: "overtap-me.firebasestorage.app",
  databaseURL: "https://overtap-me-default-rtdb.firebaseio.com",
  messagingSenderId: "215919845932",
  appId: "1:215919845932:web:e126c10d01a4f83f496789",
  measurementId: "G-VFPCV1YRR2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// 3. Initialize Realtime Database
const db = getDatabase(app);

// 🔐 Anonymous Auth — RTDB-ის წესებს მხოლოდ auth-იდენტობის დაცვა შეუძლია.
// RN-ზე persistence AsyncStorage-ით ეწყობა, რომ uid აპის გადატვირთვებს გადაურჩეს.
let auth;
if (Platform.OS === "web") {
  auth = getAuth(app);
} else {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
}

// 4. EXPORT so services can use them
export { db, auth };