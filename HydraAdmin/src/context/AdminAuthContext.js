import React, { createContext, useContext, useState, useEffect } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { ADMIN_ROLES } from '../constants/theme';
import { auth, firestore } from '../config/firebase';
import { onAuthStateChanged, signOut as firebaseSignOut, signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { getUser } from '../api/services/userService';

const AdminAuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AdminAuthProvider');
  }
  return context;
};

export const AdminAuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshUserData = async (firebaseUser) => {
    try {
      if (!firebaseUser) {
        setUser(null);
        return null;
      }

      // Get or create user document
      const userData = await getUser(firebaseUser.uid);
      
      // Merge Firebase Auth user data with Firestore data
      const updatedUser = {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: userData?.displayName || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Admin',
        photoURL: firebaseUser.photoURL,
        ...userData
      };

      // Patch: If role is missing, try to fetch from admins collection
      if (!updatedUser.role) {
        try {
          const adminDocRef = doc(firestore, 'admins', firebaseUser.uid);
          const adminDoc = await getDoc(adminDocRef);
          if (adminDoc.exists()) {
            updatedUser.role = adminDoc.data().role || 'admin';
            console.log('[HYDRA-ADMIN] Patched user role from admins collection:', updatedUser.role);
          }
        } catch (err) {
          console.error('[HYDRA-ADMIN] Error patching user role from admins collection:', err);
        }
      }

      setUser(updatedUser);
      return updatedUser;
    } catch (err) {
      console.error('[HYDRA-ADMIN] Error refreshing user data:', err);
      setError(err);
      return null;
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          await refreshUserData(firebaseUser);
          setLoading(false); // Set loading to false when user is authenticated

          // Listen for profile updates
          const userRef = doc(firestore, 'users', firebaseUser.uid);
          const unsubscribeProfile = onSnapshot(userRef, async (docSnap) => {
            if (docSnap.exists()) {
              const firestoreData = docSnap.data();
              let newDisplayName = firestoreData.displayName || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Admin';
              let patchedFromAdmins = false;
              // If displayName is missing or fallback, patch from admins collection
              if (!firestoreData.displayName || firestoreData.displayName === firebaseUser.email?.split('@')[0]) {
                try {
                  const adminDocRef = doc(firestore, 'admins', firebaseUser.uid);
                  const adminDoc = await getDoc(adminDocRef);
                  if (adminDoc.exists() && adminDoc.data().displayName) {
                    newDisplayName = adminDoc.data().displayName;
                    patchedFromAdmins = true;
                    console.log('[HYDRA-ADMIN] Patched displayName in onSnapshot from admins collection:', newDisplayName);
                  }
                } catch (err) {
                  console.error('[HYDRA-ADMIN] Error patching displayName in onSnapshot from admins collection:', err);
                }
              }
              setUser(prevUser => ({
                ...prevUser,
                ...firestoreData,
                // Preserve Firebase Auth data
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                displayName: newDisplayName,
                photoURL: firebaseUser.photoURL
              }));
              if (patchedFromAdmins) {
                console.log('[HYDRA-ADMIN] setUser called with patched displayName:', newDisplayName);
              }
            }
          });

          return () => {
            unsubscribeProfile();
          };
        } else {
          setUser(null);
          setLoading(false);
        }
      } catch (err) {
        console.error('[HYDRA-ADMIN] Auth state change error:', err);
        setError(err);
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user || !user.uid || user.role === 'admin') return;
    const interval = setInterval(() => {
      setDoc(
        doc(firestore, 'users', user.uid),
        { lastActivity: serverTimestamp() },
        { merge: true }
      );
    }, 60000); // every 60 seconds
    return () => clearInterval(interval);
  }, [user]);

  const signIn = async (email, password) => {
    try {
      setLoading(true);
      setError(null);
      
      // Sign in with Firebase Auth
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      
      // Refresh user data to get role and other details
      await refreshUserData(firebaseUser);
      
      return firebaseUser;
    } catch (err) {
      console.error('[HYDRA-ADMIN] Sign in error:', err);
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      setUser(null);
    } catch (err) {
      console.error('[HYDRA-ADMIN] Sign out error:', err);
      setError(err);
      throw err;
    }
  };

  const hasRole = (requiredRole) => {
    if (!user) return false;
    return user.role === requiredRole || user.role === 'super_admin';
  };

  const hasPermission = (permission) => {
    if (!user) return false;
    
    // Super admin has all permissions
    if (user.role === 'super_admin') return true;
    
    // Check specific permissions based on role
    const rolePermissions = ADMIN_ROLES[user.role]?.permissions || [];
    return rolePermissions.includes(permission);
  };

  const resetPassword = async (email) => {
    try {
      setLoading(true);
      setError(null);
      
      await sendPasswordResetEmail(auth, email);
      return true;
    } catch (err) {
      console.error('[HYDRA-ADMIN] Password reset error:', err);
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0000ff" />
        <Text style={{ marginTop: 10 }}>Loading...</Text>
      </View>
    );
  }

  const value = {
    user,
    loading,
    error,
    signIn,
    signOut,
    hasRole,
    hasPermission,
    resetPassword,
    refreshUserData: () => user && refreshUserData(user)
  };

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}; 