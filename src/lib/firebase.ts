import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDrTWK-qnleEovwXJXOrVdV9bVVdlUjTQI",
  authDomain: "smart-verified-helper.firebaseapp.com",
  projectId: "smart-verified-helper",
  storageBucket: "smart-verified-helper.firebasestorage.app",
  messagingSenderId: "585764467128",
  appId: "1:585764467128:web:c3635af58327e795965f4d"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
