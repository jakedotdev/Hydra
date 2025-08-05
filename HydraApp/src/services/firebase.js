import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  FIREBASE_API_KEY,
  FIREBASE_AUTH_DOMAIN,
  FIREBASE_DATABASE_URL,
  FIREBASE_PROJECT_ID,
  FIREBASE_STORAGE_BUCKET,
  FIREBASE_MESSAGING_SENDER_ID,
  FIREBASE_APP_ID
} from '@env';

// Debug logs for environment variables
console.log('[HYDRA-IOT] Environment variables:', {
  apiKey: FIREBASE_API_KEY ? 'present' : 'missing',
  authDomain: FIREBASE_AUTH_DOMAIN ? 'present' : 'missing',
  databaseURL: FIREBASE_DATABASE_URL ? 'present' : 'missing',
  projectId: FIREBASE_PROJECT_ID ? 'present' : 'missing',
  storageBucket: FIREBASE_STORAGE_BUCKET ? 'present' : 'missing',
  messagingSenderId: FIREBASE_MESSAGING_SENDER_ID ? 'present' : 'missing',
  appId: FIREBASE_APP_ID ? 'present' : 'missing'
});

// Firebase configuration using environment variables
const firebaseConfig = {
  apiKey: FIREBASE_API_KEY,
  authDomain: FIREBASE_AUTH_DOMAIN,
  databaseURL: FIREBASE_DATABASE_URL,
  projectId: FIREBASE_PROJECT_ID,
  storageBucket: FIREBASE_STORAGE_BUCKET,
  messagingSenderId: FIREBASE_MESSAGING_SENDER_ID,
  appId: FIREBASE_APP_ID
};

// Validate essential config
if (!firebaseConfig.apiKey || !firebaseConfig.projectId || !firebaseConfig.appId) {
  console.error('[HYDRA-IOT] Firebase config validation failed:', {
    apiKey: !!firebaseConfig.apiKey,
    projectId: !!firebaseConfig.projectId,
    appId: !!firebaseConfig.appId
  });
  throw new Error('[HYDRA-IOT] CRITICAL: Firebase configuration is missing essential fields (apiKey, projectId, or appId).');
}

// Initialize Firebase
console.log('[HYDRA-IOT] Initializing Firebase app...');
const app = initializeApp(firebaseConfig);
console.log('[HYDRA-IOT] Firebase app initialized successfully');

// Initialize Firebase Auth with persistence
console.log('[HYDRA-IOT] Initializing Firebase Auth...');
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});
console.log('[HYDRA-IOT] Using existing Firebase Auth instance');
console.log('[HYDRA-IOT] Firebase Auth ready');

// Initialize Realtime Database
const database = getDatabase(app);

// Initialize Firestore
const firestore = getFirestore(app);

console.log('[HYDRA-IOT] Firebase services initialized successfully');

export { app, auth, database, firestore };