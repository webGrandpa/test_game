// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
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
const analytics = getAnalytics(app);