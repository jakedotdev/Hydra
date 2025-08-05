import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, FONTS, SIZES } from '../../constants/theme.js';
import LinearGradient from 'react-native-linear-gradient';

const AdminAppInfo = ({ navigation }) => {
  const appInfo = {
    name: 'Hydra Admin',
    version: '1.0.0',
    build: '2024.1.1',
    developer: 'Hydra IoT Team',
    description: 'Administrative dashboard for Hydra IoT smart plant management system',
  };

  const appDetails = [
    {
      title: 'Version',
      value: appInfo.version,
      icon: 'tag',
      color: '#4ECDC4',
    },
    {
      title: 'Build Number',
      value: appInfo.build,
      icon: 'hammer-wrench',
      color: '#FF6B6B',
    },
    {
      title: 'Developer',
      value: appInfo.developer,
      icon: 'account-group',
      color: '#45B7D1',
    },
    {
      title: 'Platform',
      value: 'React Native',
      icon: 'cellphone',
      color: '#96CEB4',
    },
  ];

  const renderInfoItem = (item, index) => (
    <View key={index} style={styles.infoItem}>
      <View style={[styles.iconContainer, { backgroundColor: item.color + '20' }]}>
        <Icon name={item.icon} size={20} color={item.color} />
      </View>
      <View style={styles.infoContent}>
        <Text style={styles.infoTitle}>{item.title}</Text>
        <Text style={styles.infoValue}>{item.value}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <LinearGradient
          colors={[COLORS.adminPrimary, '#6BBF76']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <Text style={styles.headerTitle}>App Information</Text>
              <Text style={styles.headerSubtitle}>About Hydra Admin</Text>
            </View>
            <TouchableOpacity 
              style={styles.headerButton}
              onPress={() => navigation.goBack()}
            >
              <Icon name="arrow-left" size={24} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* App Info */}
        <View style={styles.content}>
          <View style={styles.appCard}>
            <View style={styles.appIcon}>
              <Icon name="leaf" size={48} color={COLORS.adminPrimary} />
            </View>
            <Text style={styles.appName}>{appInfo.name}</Text>
            <Text style={styles.appDescription}>{appInfo.description}</Text>
          </View>

          {/* App Details */}
          <View style={styles.detailsSection}>
            <Text style={styles.sectionTitle}>App Details</Text>
            {appDetails.map(renderInfoItem)}
          </View>

          {/* Features */}
          <View style={styles.featuresSection}>
            <Text style={styles.sectionTitle}>Key Features</Text>
            <View style={styles.featureItem}>
              <Icon name="check-circle" size={20} color={COLORS.success} />
              <Text style={styles.featureText}>User Management</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="check-circle" size={20} color={COLORS.success} />
              <Text style={styles.featureText}>Plant Monitoring</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="check-circle" size={20} color={COLORS.success} />
              <Text style={styles.featureText}>System Analytics</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="check-circle" size={20} color={COLORS.success} />
              <Text style={styles.featureText}>Admin Permissions</Text>
            </View>
          </View>

          {/* Copyright */}
          <View style={styles.copyrightSection}>
            <Text style={styles.copyrightText}>
              © 2025 Hydra IoT. All rights reserved.
            </Text>
          </View>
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
  headerGradient: {
    paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight / 2 : 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SIZES.padding,
    marginTop: 0,
  },
  headerContent: {
    flex: 1,
  },
  headerButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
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
  content: {
    padding: SIZES.padding,
  },
  appCard: {
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SIZES.base * 3,
    borderRadius: SIZES.radius,
    marginBottom: SIZES.base * 3,
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  appIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.lightBackground,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SIZES.base * 2,
  },
  appName: {
    fontSize: 24,
    fontFamily: FONTS.bold,
    color: COLORS.adminPrimary,
    marginBottom: SIZES.base,
  },
  appDescription: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: '#9E9E9E',
    textAlign: 'center',
    lineHeight: 20,
  },
  detailsSection: {
    marginBottom: SIZES.base * 3,
  },
  sectionTitle: {
    ...FONTS.h4,
    color: COLORS.adminPrimary,
    marginBottom: SIZES.base * 2,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SIZES.base * 2,
    borderRadius: SIZES.radius,
    marginBottom: SIZES.base,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SIZES.base * 2,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: '#9E9E9E',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 16,
    fontFamily: FONTS.medium,
    color: COLORS.black,
  },
  featuresSection: {
    marginBottom: SIZES.base * 3,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SIZES.base * 2,
    borderRadius: SIZES.radius,
    marginBottom: SIZES.base,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  featureText: {
    ...FONTS.body3,
    color: COLORS.black,
    marginLeft: SIZES.base,
  },
  copyrightSection: {
    alignItems: 'center',
    paddingVertical: SIZES.base * 2,
  },
  copyrightText: {
    ...FONTS.body4,
    color: COLORS.gray,
    textAlign: 'center',
  },
});

export default AdminAppInfo; 