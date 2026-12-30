import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDcIqm-0fYXYfODcyoXDaXkek6G1k4dTls",
  authDomain: "mentormind-ai-e82ce.firebaseapp.com",
  projectId: "mentormind-ai-e82ce",
  storageBucket: "mentormind-ai-e82ce.firebasestorage.app",
  messagingSenderId: "212695951472",
  appId: "1:212695951472:web:dcdce9015a012153442cb5"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
