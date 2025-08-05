import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { AdminAuthProvider } from './src/context/AdminAuthContext';
import AppNavigator from './src/navigation/AppNavigator';
import './src/config/firebase'; // Import to ensure Firebase is initialized

const App = () => {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <NavigationContainer>
          <AdminAuthProvider>
            <AppNavigator />
          </AdminAuthProvider>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

export default App; 