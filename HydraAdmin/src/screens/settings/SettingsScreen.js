import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, FONTS, SIZES } from '../../constants/theme.js';
import { auth } from '../../config/firebase';
import { signOut } from 'firebase/auth';
import { useNavigation } from '@react-navigation/native';

const SettingsScreen = () => {
  const navigation = useNavigation();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const user = auth.currentUser;

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to logout. Please try again.');
    }
  };

  const renderSettingItem = ({ icon, title, value, onPress, type = 'arrow' }) => (
    <TouchableOpacity
      style={styles.settingItem}
      onPress={onPress}
      disabled={type === 'switch'}>
      <View style={styles.settingItemLeft}>
        <Icon name={icon} size={24} color={COLORS.adminPrimary} style={styles.settingIcon} />
        <Text style={styles.settingTitle}>{title}</Text>
      </View>
      {type === 'switch' ? (
        <Switch
          value={value}
          onValueChange={onPress}
          trackColor={{ false: COLORS.lightGray, true: COLORS.adminPrimary }}
          thumbColor={COLORS.white}
        />
      ) : (
        <Icon name="chevron-right" size={24} color={COLORS.gray} />
      )}
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container}>
      {/* Profile Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Profile</Text>
        <View style={styles.profileCard}>
          <Icon name="account-circle" size={64} color={COLORS.adminPrimary} />
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.displayName || 'Admin User'}</Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
          </View>
        </View>
      </View>

      {/* Notification Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notifications</Text>
        {renderSettingItem({
          icon: 'bell-outline',
          title: 'Enable Notifications',
          value: notificationsEnabled,
          onPress: () => setNotificationsEnabled(!notificationsEnabled),
          type: 'switch',
        })}
      </View>

      {/* App Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>App Settings</Text>
        {renderSettingItem({
          icon: 'theme-light-dark',
          title: 'Dark Mode',
          value: darkMode,
          onPress: () => setDarkMode(!darkMode),
          type: 'switch',
        })}
        {renderSettingItem({
          icon: 'refresh',
          title: 'Auto Refresh Data',
          value: autoRefresh,
          onPress: () => setAutoRefresh(!autoRefresh),
          type: 'switch',
        })}
      </View>

      {/* About Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        {renderSettingItem({
          icon: 'information-outline',
          title: 'App Version',
          value: '1.0.0',
          onPress: () => {},
        })}
        {renderSettingItem({
          icon: 'shield-check-outline',
          title: 'Privacy Policy',
          onPress: () => {},
        })}
        {renderSettingItem({
          icon: 'file-document-outline',
          title: 'Terms of Service',
          onPress: () => {},
        })}
      </View>

      {/* Logout Button */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Icon name="logout" size={24} color={COLORS.error} style={styles.logoutIcon} />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  section: {
    padding: SIZES.padding,
  },
  sectionTitle: {
    ...FONTS.h3,
    color: COLORS.adminPrimary,
    marginBottom: SIZES.base,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightGray,
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
  },
  profileInfo: {
    marginLeft: SIZES.padding,
  },
  profileName: {
    ...FONTS.h3,
    color: COLORS.black,
  },
  profileEmail: {
    ...FONTS.body4,
    color: COLORS.gray,
    marginTop: 4,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SIZES.base,
    paddingHorizontal: SIZES.padding,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    marginBottom: SIZES.base,
  },
  settingItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingIcon: {
    marginRight: SIZES.base,
  },
  settingTitle: {
    ...FONTS.body3,
    color: COLORS.black,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    margin: SIZES.padding,
    padding: SIZES.padding,
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radius,
  },
  logoutIcon: {
    marginRight: SIZES.base,
  },
  logoutText: {
    ...FONTS.body3,
    color: COLORS.error,
  },
});

export default SettingsScreen;
