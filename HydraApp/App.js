import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
// import { createNativeStackNavigator } from '@react-navigation/native-stack'; // No longer needed
import { AuthProvider, useAuth } from './src/context/AuthContext';
import SplashScreen from './src/screens/SplashScreen';
import LoadingScreen from './src/screens/LoadingScreen';
import useActivityTracker from './src/hooks/useActivityTracker';
// import LoginScreen from './src/screens/auth/LoginScreen'; // No longer needed
// import RegisterScreen from './src/screens/auth/RegisterScreen'; // No longer needed
// import ForgotPasswordScreen from './src/screens/auth/ForgotPasswordScreen'; // No longer needed
// import HomeScreen from './src/screens/main/HomeScreen'; // No longer needed
// import SettingsScreen from './src/screens/main/SettingsScreen'; // No longer needed
import { app } from './src/services/firebase';
import AppNavigator from './src/navigation/AppNavigator'; // Import the main AppNavigator
import { COLORS } from './src/constants/theme';
import { View, Text } from 'react-native';

console.log('App.js is being loaded');

// Debug logs for environment variables
console.log('[HYDRA-IOT] App.js - Environment variables:', {
  apiKey: process.env.FIREBASE_API_KEY ? 'present' : 'missing',
  authDomain: process.env.FIREBASE_AUTH_DOMAIN ? 'present' : 'missing',
  databaseURL: process.env.FIREBASE_DATABASE_URL ? 'present' : 'missing',
  projectId: process.env.FIREBASE_PROJECT_ID ? 'present' : 'missing',
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET ? 'present' : 'missing',
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID ? 'present' : 'missing',
  appId: process.env.FIREBASE_APP_ID ? 'present' : 'missing'
});

// Navigation theme configuration
const navigationTheme = {
  dark: false,
  colors: {
    primary: COLORS.primary,
    background: COLORS.background,
    card: COLORS.card,
    text: COLORS.textPrimary,
    border: COLORS.gray300,
    notification: COLORS.primary,
  },
};

// App Content Component
const AppContent = () => {
  const { user, loading } = useAuth();
  const [isSplashComplete, setIsSplashComplete] = useState(false);
  
  // Track user activity when logged in
  useActivityTracker();
  
  console.log('AppContent rendering - isSplashComplete:', isSplashComplete);
  console.log('AppContent rendering - auth loading:', loading);

  useEffect(() => {
    // Reduce splash screen duration to 1.5 seconds
    const splashTimer = setTimeout(() => {
      setIsSplashComplete(true);
    }, 1500);

    // Ensure Firebase is initialized (already handled in firebase.js, but a good check)
    if (!app) {
      console.error('Firebase app is not initialized in App.js AppContent.');
    }

    return () => clearTimeout(splashTimer);
  }, []);

  // Show splash screen first
  if (!isSplashComplete) {
    return (
      <View style={{ flex: 1 }}>
        <SplashScreen onComplete={() => setIsSplashComplete(true)} />
      </View>
    );
  }

  // Then show loading screen if auth is still loading
  if (loading) {
    return (
      <View style={{ flex: 1 }}>
        <LoadingScreen message="Loading..." />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <View style={{ flex: 1 }}>
        <AppNavigator />
      </View>
    </NavigationContainer>
  );
};

// Main App Component
const App = () => {
  console.log('App component is being rendered');
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App; 