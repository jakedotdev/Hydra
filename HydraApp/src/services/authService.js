import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential
} from 'firebase/auth';
import { auth } from './firebase';
import { updateUserProfile } from './databaseService';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Register a new user with email and password
 * @param {string} email - User's email
 * @param {string} password - User's password
 * @param {string} displayName - User's display name
 * @returns {Promise} - Promise that resolves with user credential
 */
export const registerUser = async (email, password, displayName) => {
  try {
    console.log('[AUTH] Starting user registration:', { email, displayName });
    
    if (!auth) {
      throw new Error('Auth is not initialized');
    }
    
    // Create user with email and password
    console.log('[AUTH] Creating user with email and password...');
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    console.log('[AUTH] User created successfully:', userCredential.user.uid);

    // Update user profile with display name
    console.log('[AUTH] Updating user profile with display name...');
    await updateProfile(userCredential.user, {
      displayName: displayName
    });
    console.log('[AUTH] User profile updated successfully');

    // Create user document in Firestore
    console.log('[AUTH] Creating user document in Firestore...');
    const userData = {
      email,
      displayName,
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
      settings: {
        alertNotificationsEnabled: true,
        wateringNotificationsEnabled: true,
        temperatureUnit: 'celsius',
        moistureUnit: 'percentage',
        language: 'en'
      }
    };
    console.log('[AUTH] User data to save:', userData);
    
    await updateUserProfile(userCredential.user.uid, userData);
    console.log('[AUTH] User document created in Firestore successfully');

    return userCredential;
  } catch (error) {
    console.error('[AUTH] Registration error:', error);
    throw error;
  }
};

/**
 * Sign in an existing user with email and password
 * @param {string} email - User's email
 * @param {string} password - User's password
 * @param {boolean} rememberMe - Whether to persist the login session
 * @returns {Promise} - Promise that resolves with user credential
 */
export const loginUser = async (email, password, rememberMe = false) => {
  try {
    if (!auth) {
      throw new Error('Auth is not initialized');
    }

    const userCredential = await signInWithEmailAndPassword(auth, email, password);

    // Update last login timestamp
    await updateUserProfile(userCredential.user.uid, {
      lastLogin: new Date().toISOString(),
    });

    // Store auth state in AsyncStorage if remember me is enabled
    if (rememberMe) {
      const userData = {
        uid: userCredential.user.uid,
        email: userCredential.user.email,
        displayName: userCredential.user.displayName,
        emailVerified: userCredential.user.emailVerified
      };
      await AsyncStorage.setItem('@auth_state', JSON.stringify({
        user: userData,
        profile: null  // Profile will be loaded by AuthContext
      }));
      await AsyncStorage.setItem('@remember_me', JSON.stringify(true));
    } else {
      await AsyncStorage.removeItem('@auth_state');
      await AsyncStorage.removeItem('@remember_me');
    }

    return userCredential;
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};

/**
 * Logout the current user
 * @returns {Promise} - Promise that resolves when logout is complete
 */
export const logoutUser = async () => {
  try {
    if (!auth) {
      throw new Error('Auth is not initialized');
    }
    await signOut(auth);
    await AsyncStorage.removeItem('@auth_state');
    await AsyncStorage.removeItem('@remember_me');
  } catch (error) {
    console.error('Logout error:', error);
    throw error;
  }
};

/**
 * Send password reset email
 * @param {string} email - User's email
 * @returns {Promise} - Promise that resolves when email is sent
 */
export const resetPassword = async (email) => {
  try {
    if (!auth) {
      throw new Error('Auth is not initialized');
    }
    return await sendPasswordResetEmail(auth, email);
  } catch (error) {
    throw error;
  }
};

/**
 * Update user's password
 * @param {string} currentPassword - User's current password
 * @param {string} newPassword - User's new password
 * @returns {Promise} - Promise that resolves when password is updated
 */
export const changePassword = async (currentPassword, newPassword) => {
  try {
    if (!auth) {
      throw new Error('Auth is not initialized');
    }
    const user = auth.currentUser;

    if (!user) {
      throw new Error('No user is currently signed in');
    }

    // Re-authenticate user before changing password
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);

    // Update password
    return await updatePassword(user, newPassword);
  } catch (error) {
    throw error;
  }
};

/**
 * Get the current authenticated user
 * @returns {Object|null} - Current user or null if not authenticated
 */
export const getCurrentUser = () => {
  try {
    if (!auth) {
      console.error('Auth is not initialized');
      return null;
    }
    return auth.currentUser;
  } catch (error) {
    console.error('Error getting current user:', error);
    return null;
  }
};

/**
 * Subscribe to auth state changes
 * @param {Function} callback - Callback function to handle auth state changes
 * @returns {Function} - Unsubscribe function
 */
export const subscribeAuthState = (callback) => {
  if (!auth) {
    throw new Error('Auth is not initialized');
  }
  return onAuthStateChanged(auth, callback);
};
