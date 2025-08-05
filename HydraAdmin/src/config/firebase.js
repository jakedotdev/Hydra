import { initializeApp, getApps } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_PROJECT_ID,
  FIREBASE_STORAGE_BUCKET, FIREBASE_MESSAGING_SENDER_ID,
  FIREBASE_APP_ID, FIREBASE_DATABASE_URL
} from '@env';

// Debug log to check environment variables
console.log('[HYDRA-ADMIN] Environment variables:', {
  apiKey: FIREBASE_API_KEY ? 'exists' : 'missing',
  authDomain: FIREBASE_AUTH_DOMAIN ? 'exists' : 'missing',
  projectId: FIREBASE_PROJECT_ID ? 'exists' : 'missing',
  storageBucket: FIREBASE_STORAGE_BUCKET ? 'exists' : 'missing',
  messagingSenderId: FIREBASE_MESSAGING_SENDER_ID ? 'exists' : 'missing',
  appId: FIREBASE_APP_ID ? 'exists' : 'missing',
  databaseURL: FIREBASE_DATABASE_URL ? 'exists' : 'missing',
});

const firebaseConfig = {
  apiKey: FIREBASE_API_KEY,
  authDomain: FIREBASE_AUTH_DOMAIN,
  projectId: FIREBASE_PROJECT_ID,
  storageBucket: FIREBASE_STORAGE_BUCKET,
  messagingSenderId: FIREBASE_MESSAGING_SENDER_ID,
  appId: FIREBASE_APP_ID,
  databaseURL: FIREBASE_DATABASE_URL
};

if (!firebaseConfig.apiKey || !firebaseConfig.projectId || !firebaseConfig.appId) {
  console.error('[HYDRA-ADMIN] Missing Firebase config values:', {
    apiKey: !!firebaseConfig.apiKey,
    projectId: !!firebaseConfig.projectId,
    appId: !!firebaseConfig.appId
  });
  throw new Error('Missing essential Firebase configuration. Please check your .env file.');
}

// Initialize Firebase app only once
let app;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
  console.log('[HYDRA-ADMIN] Firebase app initialized');
} else {
  app = getApps()[0];
  console.log('[HYDRA-ADMIN] Using existing Firebase app');
}

const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});
const firestore = getFirestore(app);
const database = getDatabase(app);

console.log('[HYDRA-ADMIN] Firebase services initialized');

export { app, auth, firestore, database }; 