import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AdminAuthContext';
import LoginScreen from '../screens/auth/LoginScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import AccountSettingsScreen from '../screens/profile/AccountSettingsScreen';
import AdminRegisterScreen from '../screens/auth/AdminRegisterScreen';
import BottomTabNavigator from './BottomTabNavigator';
import AdminPermissions from '../screens/admin/AdminPermissions';
import SystemAnalytics from '../screens/admin/SystemAnalytics';
import HelpCenter from '../screens/admin/HelpCenter';
import About from '../screens/admin/About';
import Terms from '../screens/admin/Terms';
import AdminSupport from '../screens/admin/AdminSupport';
import AdminAppInfo from '../screens/admin/AdminAppInfo';
import AdminTerms from '../screens/admin/AdminTerms';
import AdminSettings from '../screens/admin/AdminSettings';
import UserManagement from '../screens/admin/UserManagement';
import AdminHelp from '../screens/admin/AdminHelp';
import AdminDocumentation from '../screens/admin/AdminDocumentation';

// Plant Management Screens
import AddPlantScreen from '../screens/plants/AddPlantScreen';
import EditPlantScreen from '../screens/plants/EditPlantScreen';
import PlantDetailsScreen from '../screens/plants/PlantDetailsScreen';

// Soil Type Management Screens
import AddSoilTypeScreen from '../screens/soils/AddSoilTypeScreen';
import EditSoilTypeScreen from '../screens/soils/EditSoilTypeScreen';
import SoilTypeDetailsScreen from '../screens/soils/SoilTypeDetailsScreen';

// CSV Upload Screen
import CSVUploadScreen from '../screens/upload/CSVUploadScreen';

const Stack = createNativeStackNavigator();

const AppNavigator = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return null; // Let the AdminAuthProvider handle the loading state
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right'
      }}
    >
      {!user ? (
        // Auth Stack
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="AdminRegister" component={AdminRegisterScreen} />
        </>
      ) : (
        // App Stack
        <>
          <Stack.Screen name="MainTabs" component={BottomTabNavigator} />
          
          {/* Plant Management Screens */}
          <Stack.Screen name="AddPlant" component={AddPlantScreen} />
          <Stack.Screen name="EditPlant" component={EditPlantScreen} />
          <Stack.Screen name="PlantDetails" component={PlantDetailsScreen} />
          
          {/* Soil Type Management Screens */}
          <Stack.Screen name="AddSoilType" component={AddSoilTypeScreen} />
          <Stack.Screen name="EditSoilType" component={EditSoilTypeScreen} />
          <Stack.Screen name="SoilTypeDetails" component={SoilTypeDetailsScreen} />
          
          {/* CSV Upload Screen */}
          <Stack.Screen name="CSVUpload" component={CSVUploadScreen} />
          
          {/* Admin Screens */}
          <Stack.Screen name="AdminPermissions" component={AdminPermissions} />
          <Stack.Screen name="SystemAnalytics" component={SystemAnalytics} />
          <Stack.Screen name="HelpCenter" component={HelpCenter} />
          <Stack.Screen name="About" component={About} />
          <Stack.Screen name="Terms" component={Terms} />
          <Stack.Screen name="AdminSupport" component={AdminSupport} />
          <Stack.Screen name="AdminAppInfo" component={AdminAppInfo} />
          <Stack.Screen name="AdminTerms" component={AdminTerms} />
          <Stack.Screen name="AdminSettings" component={AdminSettings} />
          <Stack.Screen name="UserManagement" component={UserManagement} />
          <Stack.Screen name="AdminHelp" component={AdminHelp} />
          <Stack.Screen name="AdminDocumentation" component={AdminDocumentation} />
        </>
      )}
    </Stack.Navigator>
  );
};

export default AppNavigator; 