import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Switch,
  Alert,
  Animated,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, FONTS, SIZES } from '../../constants/theme.js';
import LinearGradient from 'react-native-linear-gradient';

const { width } = Dimensions.get('window');

const AdminSettings = ({ navigation }) => {
  const [settings, setSettings] = useState({
    notifications: true,
    darkMode: false,
    autoRefresh: true,
    dataSync: true,
    analytics: true,
    securityLogs: true,
    backupEnabled: true,
    debugMode: false,
  });

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    // Start animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const toggleSetting = (key) => {
    setSettings(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const saveSettings = async () => {
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      Alert.alert('Success', 'Settings saved successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to save settings');
    }
  };

  const settingsSections = [
    {
      title: 'Notifications',
      icon: 'bell',
      color: COLORS.adminPrimary,
      settings: [
        {
          key: 'notifications',
          title: 'Push Notifications',
          description: 'Receive alerts for important events',
          type: 'switch',
        },
      ],
    },
    {
      title: 'Appearance',
      icon: 'palette',
      color: '#FF6B35',
      settings: [
        {
          key: 'darkMode',
          title: 'Dark Mode',
          description: 'Switch between light and dark themes',
          type: 'switch',
        },
      ],
    },
    {
      title: 'Data & Sync',
      icon: 'sync',
      color: '#45B7D1',
      settings: [
        {
          key: 'autoRefresh',
          title: 'Auto Refresh',
          description: 'Automatically refresh data every 30 seconds',
          type: 'switch',
        },
        {
          key: 'dataSync',
          title: 'Background Sync',
          description: 'Sync data in the background',
          type: 'switch',
        },
      ],
    },
    {
      title: 'Analytics & Monitoring',
      icon: 'chart-line',
      color: '#96CEB4',
      settings: [
        {
          key: 'analytics',
          title: 'Usage Analytics',
          description: 'Collect anonymous usage data',
          type: 'switch',
        },
        {
          key: 'securityLogs',
          title: 'Security Logs',
          description: 'Track security-related activities',
          type: 'switch',
        },
      ],
    },
    {
      title: 'System',
      icon: 'cog',
      color: '#A78BFA',
      settings: [
        {
          key: 'backupEnabled',
          title: 'Auto Backup',
          description: 'Automatically backup system data',
          type: 'switch',
        },
        {
          key: 'debugMode',
          title: 'Debug Mode',
          description: 'Enable debug features (not recommended)',
          type: 'switch',
        },
      ],
    },
  ];

  const renderSettingItem = (setting) => (
    <Animated.View
      key={setting.key}
      style={[
        styles.settingItem,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <View style={styles.settingContent}>
        <View style={styles.settingInfo}>
          <Text style={styles.settingTitle}>{setting.title}</Text>
          <Text style={styles.settingDescription}>{setting.description}</Text>
        </View>
        <Switch
          value={settings[setting.key]}
          onValueChange={() => toggleSetting(setting.key)}
          trackColor={{ false: COLORS.lightGray, true: setting.color + '40' }}
          thumbColor={settings[setting.key] ? setting.color : COLORS.white}
          ios_backgroundColor={COLORS.lightGray}
        />
      </View>
    </Animated.View>
  );

  const renderSection = (section) => (
    <Animated.View
      key={section.title}
      style={[
        styles.section,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionIcon, { backgroundColor: section.color + '20' }]}>
          <Icon name={section.icon} size={24} color={section.color} />
        </View>
        <Text style={styles.sectionTitle}>{section.title}</Text>
      </View>
      {section.settings.map(renderSettingItem)}
    </Animated.View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Enhanced Header with Gradient */}
        <LinearGradient
          colors={[COLORS.adminPrimary, '#6BBF76']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <Animated.View
            style={[
              styles.headerContent,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <Icon name="arrow-left" size={24} color={COLORS.white} />
            </TouchableOpacity>
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>Admin Settings</Text>
              <Text style={styles.headerSubtitle}>Configure your preferences</Text>
            </View>
            <TouchableOpacity
              style={styles.saveButton}
              onPress={saveSettings}
              activeOpacity={0.7}
            >
              <Icon name="check" size={20} color={COLORS.white} />
            </TouchableOpacity>
          </Animated.View>
        </LinearGradient>

        {/* Settings Content */}
        <View style={styles.content}>
          {settingsSections.map(renderSection)}
          
          {/* Quick Actions */}
          <Animated.View
            style={[
              styles.quickActions,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <Text style={styles.quickActionsTitle}>Quick Actions</Text>
            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.actionButton}>
                <Icon name="backup-restore" size={24} color={COLORS.adminPrimary} />
                <Text style={styles.actionText}>Backup Now</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton}>
                <Icon name="refresh" size={24} color={COLORS.adminPrimary} />
                <Text style={styles.actionText}>Sync Data</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton}>
                <Icon name="shield-check" size={24} color={COLORS.adminPrimary} />
                <Text style={styles.actionText}>Security Check</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingTop: 10,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  backButton: {
    padding: 8,
    marginRight: 16,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    ...FONTS.h2,
    color: COLORS.white,
    marginBottom: 4,
  },
  headerSubtitle: {
    ...FONTS.body3,
    color: COLORS.white,
    opacity: 0.9,
  },
  saveButton: {
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
  },
  content: {
    padding: SIZES.padding,
  },
  section: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    marginBottom: SIZES.base * 2,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SIZES.base * 2,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SIZES.base * 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: FONTS.bold,
    color: COLORS.adminPrimary,
  },
  settingItem: {
    padding: SIZES.base * 2,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  settingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingInfo: {
    flex: 1,
    marginRight: SIZES.base * 2,
  },
  settingTitle: {
    fontSize: 16,
    fontFamily: FONTS.medium,
    color: COLORS.black,
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: COLORS.gray,
  },
  quickActions: {
    marginTop: SIZES.base * 2,
  },
  quickActionsTitle: {
    ...FONTS.h4,
    color: COLORS.adminPrimary,
    marginBottom: SIZES.base * 2,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    backgroundColor: COLORS.white,
    padding: SIZES.base * 2,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    marginHorizontal: SIZES.base,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  actionText: {
    ...FONTS.body4,
    color: COLORS.adminPrimary,
    marginTop: SIZES.base,
  },
});

export default AdminSettings; 