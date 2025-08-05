import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, StyleSheet, Text, Platform, Animated, Dimensions } from 'react-native';
import { useAuth } from '../context/AuthContext';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, SHADOWS, ANIMATIONS } from '../constants/theme';
import LoadingScreen from '../screens/auth/LoadingScreen';
import { BlurView } from '@react-native-community/blur';

// Auth Screens
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import PrivacyPolicyScreen from '../screens/main/PrivacyPolicyScreen';
import TermsOfServiceScreen from '../screens/main/TermsOfServiceScreen';

// Main Screens
import HomeScreen from '../screens/main/HomeScreen';
import PlantDetailScreen from '../screens/main/PlantDetailScreen';
import ChartsScreen from '../screens/main/ChartsScreen';
import HistoryScreen from '../screens/main/HistoryScreen';
import ProfileScreen from '../screens/main/ProfileScreen';
import SettingsScreen from '../screens/main/SettingsScreen';
import AddPlantScreen from '../screens/main/AddPlantScreen';
import PlantConditionsScreen from '../screens/main/PlantConditionsScreen';
import EditPlantScreen from '../screens/main/EditPlantScreen';
import PlantDetailsScreen from '../screens/main/PlantDetailsScreen';
import FAQScreen from '../screens/main/FAQScreen';
import ContactSupportScreen from '../screens/main/ContactSupportScreen';
import UserGuideScreen from '../screens/main/UserGuideScreen';
import TroubleshootingScreen from '../screens/main/TroubleshootingScreen';
import AppInfoScreen from '../screens/main/AppInfoScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Auth navigator
const AuthNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
    </Stack.Navigator>
  );
};

// Custom tab bar icon component with animation
const TabBarIcon = ({ focused, iconName }) => {
  const scaleAnim = React.useRef(new Animated.Value(1)).current;
  const opacityAnim = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: focused ? 1.1 : 1,
        useNativeDriver: true,
        ...ANIMATIONS.spring,
      }),
      Animated.timing(opacityAnim, {
        toValue: focused ? 1 : 0.7,
        duration: ANIMATIONS.normal,
        useNativeDriver: true,
      }),
    ]).start();
  }, [focused]);

  return (
    <View style={styles.tabIconContainer}>
      <Animated.View 
        style={[
          styles.iconWrapper,
          focused && styles.iconWrapperFocused,
          {
            transform: [{ scale: scaleAnim }],
            opacity: opacityAnim,
          }
        ]}
      >
        <Icon
          name={iconName}
          size={SIZES.iconLarge + 2}
          color={focused ? COLORS.primary : COLORS.gray600}
        />
      </Animated.View>
    </View>
  );
};

// Main tab navigator
const MainTabNavigator = () => {
  const centerScaleAnim = React.useRef(new Animated.Value(1)).current;
  const centerOpacityAnim = React.useRef(new Animated.Value(1)).current;

  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused }) => {
          let iconName;

          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'PlantDetails') {
            iconName = focused ? 'sprout' : 'sprout-outline';
          } else if (route.name === 'Charts') {
            iconName = focused ? 'chart-line' : 'chart-line-variant';
          } else if (route.name === 'History') {
            iconName = focused ? 'history' : 'history';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'account' : 'account-outline';
          }

          return <TabBarIcon focused={focused} iconName={iconName} />;
        },
        tabBarShowLabel: true,
        tabBarLabel: ({ focused, color }) => {
          let label;
          if (route.name === 'Home') {
            label = 'Home';
          } else if (route.name === 'PlantDetails') {
            label = 'Plants';
          } else if (route.name === 'Charts') {
            label = 'Analytics';
          } else if (route.name === 'History') {
            label = 'History';
          } else if (route.name === 'Profile') {
            label = 'Profile';
          }
          return (
            <Text style={[
              styles.tabBarLabel,
              { color: focused ? COLORS.primary : COLORS.gray600 }
            ]}>
              {label}
            </Text>
          );
        },
        tabBarStyle: {
          position: 'relative',
          height: 90,
          paddingBottom: 20,
          paddingTop: 12,
          backgroundColor: COLORS.white,
          borderTopWidth: 1,
          borderTopColor: COLORS.gray200,
          elevation: 8,
          shadowColor: COLORS.black,
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
        },
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.gray600,
      })}
    >
      <Tab.Screen
        name="PlantDetails"
        component={PlantDetailsScreen}
        options={{ headerShown: false }}
      />
      <Tab.Screen
        name="Charts"
        component={ChartsScreen}
        options={{ headerShown: false }}
      />
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ 
          headerShown: false,
          tabBarIcon: ({ focused }) => {
            React.useEffect(() => {
              Animated.parallel([
                Animated.spring(centerScaleAnim, {
                  toValue: focused ? 1.1 : 1,
                  useNativeDriver: true,
                  ...ANIMATIONS.spring,
                }),
                Animated.timing(centerOpacityAnim, {
                  toValue: focused ? 1 : 0.7,
                  duration: ANIMATIONS.normal,
                  useNativeDriver: true,
                }),
              ]).start();
            }, [focused]);

            return (
              <View style={styles.centerIconContainer}>
                <Animated.View 
                  style={[
                    styles.centerIconWrapper,
                    focused && styles.centerIconWrapperFocused,
                    {
                      transform: [{ scale: centerScaleAnim }],
                      opacity: centerOpacityAnim,
                    }
                  ]}
                >
                  <Icon
                    name={focused ? 'home' : 'home-outline'}
                    size={SIZES.iconLarge}
                    color={focused ? COLORS.primary : COLORS.gray600}
                  />
                </Animated.View>
              </View>
            );
          },
        }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{ headerShown: false }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ headerShown: false }}
      />
    </Tab.Navigator>
  );
};

// Main stack navigator (includes tabs and other screens)
const MainNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="FAQ" component={FAQScreen} />
      <Stack.Screen name="ContactSupport" component={ContactSupportScreen} />
      <Stack.Screen name="UserGuide" component={UserGuideScreen} />
      <Stack.Screen name="Troubleshooting" component={TroubleshootingScreen} />
      <Stack.Screen name="AppInfo" component={AppInfoScreen} />
      <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
      <Stack.Screen name="TermsOfService" component={TermsOfServiceScreen} />
      <Stack.Screen name="AddPlant" component={AddPlantScreen} />
      <Stack.Screen name="PlantConditions" component={PlantConditionsScreen} />
      <Stack.Screen name="EditPlant" component={EditPlantScreen} />
      <Stack.Screen name="PlantDetail" component={PlantDetailScreen} />
    </Stack.Navigator>
  );
};

// Root navigator
const AppNavigator = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {user ? (
        <Stack.Screen name="Main" component={MainNavigator} />
      ) : (
        <Stack.Screen name="Auth" component={AuthNavigator} />
      )}
    </Stack.Navigator>
  );
};

// Styles for enhanced tab bar
const styles = StyleSheet.create({
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    height: '100%',
  },
  iconWrapper: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  centerIconContainer: {
    position: 'absolute',
    bottom: 1,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerIconWrapper: {
    width: 65,
    height: 65,
    borderRadius: 32.5,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.medium,
  },
  centerIconWrapperFocused: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  iconWrapperFocused: {
    backgroundColor: COLORS.primaryLightest,
    ...SHADOWS.medium,
  },
  tabBarLabel: {
    fontSize: 12,
    marginTop: 8,
    marginBottom: 4,
  },
});

export default AppNavigator;
