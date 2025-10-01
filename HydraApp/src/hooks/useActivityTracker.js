import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { updateUserActivity } from '../services/databaseService';
import { useAuth } from '../context/AuthContext';

/**
 * Hook to track user activity and update lastActivity timestamp
 * Updates activity every 30 seconds when app is active
 */
export const useActivityTracker = () => {
  const { user } = useAuth();
  const intervalRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    if (!user?.uid) return;

    const startActivityTracking = () => {
      // Clear any existing interval
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }

      // Update activity immediately
      updateUserActivity(user.uid);

      // Set up interval to update activity every 30 seconds
      intervalRef.current = setInterval(() => {
        updateUserActivity(user.uid);
      }, 30000); // 30 seconds
    };

    const stopActivityTracking = () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };

    const handleAppStateChange = (nextAppState) => {
      if (appStateRef.current.match(/inactive|background/) && nextAppState === 'active') {
        // App has come to the foreground
        startActivityTracking();
      } else if (nextAppState.match(/inactive|background/)) {
        // App has gone to the background
        stopActivityTracking();
      }
      appStateRef.current = nextAppState;
    };

    // Start tracking when component mounts
    startActivityTracking();

    // Listen for app state changes
    const subscription = AppState.addEventListener('change', handleAppStateChange);

    // Cleanup on unmount
    return () => {
      stopActivityTracking();
      subscription?.remove();
    };
  }, [user?.uid]);

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);
};

export default useActivityTracker;
