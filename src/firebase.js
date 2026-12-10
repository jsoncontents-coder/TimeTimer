import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FIREBASE } from './config';

export const configured = !!FIREBASE.apiKey && !!FIREBASE.projectId;

let app = null;
let auth = null;
let db = null;
if (configured) {
  app = getApps().length ? getApp() : initializeApp(FIREBASE);
  try {
    auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch (e) {
    auth = getAuth(app);
  }
  db = getFirestore(app);
}

export { app, auth, db };
