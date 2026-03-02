import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC_ZBIU9HQm-mmYvGOgoAEoeUsMwNKn3PY",
  authDomain: "resqlink-865aa.firebaseapp.com",
  projectId: "resqlink-865aa",
  storageBucket: "resqlink-865aa.firebasestorage.app",
  messagingSenderId: "1026297222122",
  appId: "1:1026297222122:web:57680aa47f4edf6a2b5893",
  measurementId: "G-WEQ3HPP9FY"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
