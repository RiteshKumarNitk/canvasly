
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  "projectId": "canvasly-x2jib",
  "appId": "1:171833060280:web:1504cbca5d30c41f57bd4d",
  "storageBucket": "canvasly-x2jib.firebasestorage.app",
  "apiKey": "AIzaSyCw1wdNpPv53UoU-PDii2I3owPSTyTRI6k",
  "authDomain": "canvasly-x2jib.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "171833060280"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);

export { app, db };
