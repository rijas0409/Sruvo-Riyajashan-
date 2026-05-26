import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCYJ18gQjCFVWS6vIZ6FwQM7xY73Sq6auY",
  authDomain: "speedy-oath-btn3v.firebaseapp.com",
  projectId: "speedy-oath-btn3v",
  storageBucket: "speedy-oath-btn3v.firebasestorage.app",
  messagingSenderId: "909985604822",
  appId: "1:909985604822:web:7d85e89534216d43479577"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
