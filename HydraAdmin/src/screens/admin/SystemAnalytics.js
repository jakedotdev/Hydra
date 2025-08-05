import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, FONTS, SIZES } from '../../constants/theme.js';
import { firestore } from '../../config/firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';

const SystemAnalytics = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalPlants: 0,
    activePlants: 0,
    totalPots: 0,
    activePots: 0,
    systemUptime: '0h 0m',
    lastUpdate: new Date(),
  });

  useEffect(() => {
    loadAnalytics();
    const interval = setInterval(loadAnalytics, 60000); // Update every minute
    return () => clearInterval(interval);
  }, []);

  const loadAnalytics = async () => {
    try {
      // Get users stats
      const usersSnapshot = await getDocs(collection(firestore, 'users'));
      const activeUsersSnapshot = await getDocs(
        query(collection(firestore, 'users'), where('status', '==', 'active'))
      );

      // Get plants stats
      const plantsSnapshot = await getDocs(collection(firestore, 'plants'));
      const activePlantsSnapshot = await getDocs(
        query(collection(firestore, 'plants'), where('status', '==', 'active'))
      );

      // Get pots stats
      const potsSnapshot = await getDocs(collection(firestore, 'pots'));
      const activePotsSnapshot = await getDocs(
        query(collection(firestore, 'pots'), where('status', '==', 'active'))
      );

      setStats({
        totalUsers: usersSnapshot.size,
        activeUsers: activeUsersSnapshot.size,
        totalPlants: plantsSnapshot.size,
        activePlants: activePlantsSnapshot.size,
        totalPots: potsSnapshot.size,
        activePots: activePotsSnapshot.size,
        systemUptime: calculateUptime(),
        lastUpdate: new Date(),
      });
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateUptime = () => {
    // This is a placeholder. In a real app, you would track actual system uptime
    const hours = Math.floor(Math.random() * 24);
    const minutes = Math.floor(Math.random() * 60);
    return `${hours}h ${minutes}m`;
  };

  const renderStatCard = (title, value, icon, color) => (
    <View style={styles.statCard}>
      <View style={[styles.iconContainer, { backgroundColor: color }]}>
        <Icon name={icon} size={24} color={COLORS.white} />
      </View>
      <View style={styles.statInfo}>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statTitle}>{title}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.title}>System Analytics</Text>
          <Text style={styles.subtitle}>
            Last updated: {stats.lastUpdate.toLocaleTimeString()}
          </Text>
        </View>

        <View style={styles.statsGrid}>
          {renderStatCard(
            'Total Users',
            stats.totalUsers,
            'account-group',
            COLORS.adminPrimary,
          )}
          {renderStatCard(
            'Active Users',
            stats.activeUsers,
            'account-check',
            COLORS.success,
          )}
          {renderStatCard(
            'Total Plants',
            stats.totalPlants,
            'flower',
            COLORS.adminPrimary,
          )}
          {renderStatCard(
            'Active Plants',
            stats.activePlants,
            'flower-outline',
            COLORS.success,
          )}
          {renderStatCard(
            'Total Pots',
            stats.totalPots,
            'pot',
            COLORS.adminPrimary,
          )}
          {renderStatCard(
            'Active Pots',
            stats.activePots,
            'pot-mix',
            COLORS.success,
          )}
        </View>

        <View style={styles.systemInfo}>
          <Text style={styles.sectionTitle}>System Information</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>System Uptime</Text>
              <Text style={styles.infoValue}>{stats.systemUptime}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Last Update</Text>
              <Text style={styles.infoValue}>
                {stats.lastUpdate.toLocaleString()}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.adminPrimary} />
        </View>
      )}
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
    padding: SIZES.padding,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  title: {
    ...FONTS.h2,
    color: COLORS.adminPrimary,
    marginBottom: 4,
  },
  subtitle: {
    ...FONTS.body3,
    color: COLORS.gray,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: SIZES.padding,
  },
  statCard: {
    width: '50%',
    padding: SIZES.base,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SIZES.base,
  },
  statInfo: {
    marginLeft: SIZES.base,
  },
  statValue: {
    ...FONTS.h2,
    color: COLORS.black,
  },
  statTitle: {
    ...FONTS.body3,
    color: COLORS.gray,
  },
  systemInfo: {
    padding: SIZES.padding,
  },
  sectionTitle: {
    ...FONTS.h3,
    color: COLORS.adminPrimary,
    marginBottom: SIZES.base,
  },
  infoCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SIZES.base,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  infoLabel: {
    ...FONTS.body3,
    color: COLORS.gray,
  },
  infoValue: {
    ...FONTS.body3,
    color: COLORS.black,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
});

export default SystemAnalytics; 