import React, { createContext, useState, useEffect, useContext } from 'react';
import { subscribeAuthState, logoutUser } from '../services/authService';
import { getUserProfile, initializePots, synchronizePlantsWithPots } from '../services/databaseService';
import PushNotificationService from '../services/pushNotificationService';
import PlantAlertService from '../services/plantAlertService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut as firebaseSignOut, updateProfile as firebaseUpdateProfile, onAuthStateChanged, updateEmail, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { doc, updateDoc, getDoc, setDoc } from 'firebase/firestore';
import { app, auth, firestore } from '../services/firebase';

// Create the auth context
const AuthContext = createContext();

// Custom hook to use the auth context
export const useAuth = () => {
  return useContext(AuthContext);
};

// Auth provider component
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rememberMe, setRememberMe] = useState(false);
  const [firebaseInitialized, setFirebaseInitialized] = useState(false);

  useEffect(() => {
    // Check if Firebase is initialized
    if (app) {
      setFirebaseInitialized(true);
    }
  }, []);

  useEffect(() => {
    if (!firebaseInitialized) return;

    const initializeAuth = async () => {
      try {
        // Check for stored auth state
        const storedAuth = await AsyncStorage.getItem('@auth_state');
        const storedRememberMe = await AsyncStorage.getItem('@remember_me');
        
        if (storedAuth && storedRememberMe === 'true') {
          const { user: storedUser, profile: storedProfile } = JSON.parse(storedAuth);
          setUser(storedUser);
          setUserProfile(storedProfile);
          setRememberMe(true);
        }

        // Subscribe to auth state changes
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
          console.log('AuthContext: Auth state changed:', user ? `User logged in (${user.email})` : 'User logged out');

          if (user) {
            console.log('AuthContext: User details:', {
              uid: user.uid,
              email: user.email,
              displayName: user.displayName,
              emailVerified: user.emailVerified
            });

            // Set current user immediately
            const userData = {
              uid: user.uid,
              email: user.email,
              displayName: user.displayName,
              emailVerified: user.emailVerified
            };
            setUser(userData);

            // Fetch user profile from Firestore
            try {
              const profile = await getUserProfile(user.uid);
              setUserProfile(profile);

              // Initialize pots in Realtime Database
              try {
                await initializePots();
                console.log('Pots initialized successfully for user:', user.uid);
              } catch (potError) {
                console.log('Pots may already be initialized or error occurred:', potError.message);
              }

              // Synchronize existing plants with pots
              try {
                await synchronizePlantsWithPots(user.uid);
                console.log('Plants synchronized with pots for user:', user.uid);
              } catch (syncError) {
                console.log('Plant synchronization error:', syncError.message);
              }

              // Update stored profile if remember me is enabled
              if (rememberMe) {
                await AsyncStorage.setItem('@auth_state', JSON.stringify({
                  user: userData,
                  profile: profile
                }));
              }
            } catch (error) {
              console.error('Error fetching user profile:', error);
            }
          } else {
            setUser(null);
            setUserProfile(null);
            if (!rememberMe) {
              await AsyncStorage.removeItem('@auth_state');
            }
          }
          setLoading(false);
        });

        return () => unsubscribe();
      } catch (error) {
        console.error('Error initializing auth:', error);
        setLoading(false);
      }
    };

    initializeAuth();
  }, [rememberMe, firebaseInitialized]);

  // Update user profile in Firestore
  const updateUserProfile = async (profileData) => {
    if (!user) throw new Error('No user logged in');
    if (!profileData || typeof profileData !== 'object') {
      throw new Error('Invalid profile data');
    }
    
    try {
      // Update Firebase Auth profile first
      if (profileData.displayName || profileData.photoURL) {
        await firebaseUpdateProfile(auth.currentUser, {
          displayName: profileData.displayName || user.displayName,
          photoURL: profileData.photoURL || user.photoURL
        });
      }

      // Update Firestore profile
      const updatedProfile = {
        ...(userProfile || {}),
        ...profileData,
        updatedAt: new Date().toISOString()
      };
      
      await setDoc(doc(firestore, 'users', user.uid), updatedProfile, { merge: true });

      // Update local states
      setUser(prev => ({
        ...prev,
        displayName: profileData.displayName || prev.displayName,
        photoURL: profileData.photoURL || prev.photoURL
      }));
      
      setUserProfile(updatedProfile);

      // Update stored profile if remember me is enabled
      if (rememberMe) {
        const storedAuth = await AsyncStorage.getItem('@auth_state');
        if (storedAuth) {
          const { user: storedUser } = JSON.parse(storedAuth);
          const updatedStoredUser = {
            ...storedUser,
            displayName: profileData.displayName || storedUser.displayName,
            photoURL: profileData.photoURL || storedUser.photoURL
          };
          await AsyncStorage.setItem('@auth_state', JSON.stringify({
            user: updatedStoredUser,
            profile: updatedProfile
          }));
        }
      }

      return updatedProfile;
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  };

  // Update user email
  const updateUserEmail = async (newEmail, currentPassword) => {
    if (!user) throw new Error('No user logged in');

    // Reauthenticate user
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(auth.currentUser, credential);

    // Update email
    await updateEmail(auth.currentUser, newEmail);

    // Update user profile
    await updateUserProfile({
      email: newEmail
    });
  };

  // Update user password
  const updateUserPassword = async (currentPassword, newPassword) => {
    if (!user) throw new Error('No user logged in');

    // Reauthenticate user
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(auth.currentUser, credential);

    // Update password
    await updatePassword(auth.currentUser, newPassword);
  };

  // Update user profile in Firebase Auth
  const updateProfileInFirebase = async (displayName, photoURL) => {
    try {
      if (!auth.currentUser) {
        throw new Error('No authenticated user found');
      }
      
      const updates = {};
      if (displayName !== undefined) updates.displayName = displayName;
      if (photoURL !== undefined) updates.photoURL = photoURL;
      
      if (Object.keys(updates).length > 0) {
        await firebaseUpdateProfile(auth.currentUser, updates);
        // Update local user state with the latest auth data
        setUser(prev => ({
          ...prev,
          ...updates
        }));
      }
    } catch (error) {
      console.error('Update profile error:', error);
      throw error;
    }
  };

  // Logout function
  const logout = async () => {
    try {
      console.log('AuthContext: Logging out user...');
      await logoutUser();
      await AsyncStorage.removeItem('@auth_state');
      console.log('AuthContext: User logged out successfully');
    } catch (error) {
      console.error('AuthContext: Error logging out:', error);
      throw error;
    }
  };

  // Sign in function
  const signIn = async (email, password) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      setUser(userCredential.user);
      return userCredential.user;
    } catch (error) {
      console.error('Sign in error:', error);
      throw error;
    }
  };

  // Sign up function
  const signUp = async (email, password) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      setUser(userCredential.user);
      return userCredential.user;
    } catch (error) {
      console.error('Sign up error:', error);
      throw error;
    }
  };

  // Sign out function
  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      setUser(null);
      setUserProfile(null);
    } catch (error) {
      console.error('Sign out error:', error);
      throw error;
    }
  };

  // Value to be provided to consumers
  const value = {
    user,
    userProfile,
    loading,
    rememberMe,
    setRememberMe,
    updateUserProfile,
    updateUserEmail,
    updateUserPassword,
    logout: logoutUser
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
