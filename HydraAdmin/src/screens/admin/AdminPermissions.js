import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  SafeAreaView,
  ActivityIndicator,
  Animated,
  StatusBar,
  Switch,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, FONTS, SIZES } from '../../constants/theme.js';
import { auth, firestore } from '../../config/firebase';
import { collection, getDocs, addDoc, doc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import LinearGradient from 'react-native-linear-gradient';

const { width } = Dimensions.get('window');

const AdminPermissions = () => {
  const [loading, setLoading] = useState(true);
  const [admins, setAdmins] = useState([]);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [permissions, setPermissions] = useState({
    userManagement: true,
    contentModeration: true,
    systemSettings: false,
    dataExport: true,
    analyticsAccess: false,
    backupRestore: false,
    securityLogs: true,
    apiAccess: false,
  });

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    loadAdmins();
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

  const loadAdmins = async () => {
    try {
      const adminsRef = collection(firestore, 'admins');
      const snapshot = await getDocs(adminsRef);
      const adminList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setAdmins(adminList);
    } catch (error) {
      Alert.alert('Error', 'Failed to load admin list');
    } finally {
      setLoading(false);
    }
  };

  const handleAddAdmin = async () => {
    if (!newAdminEmail) {
      Alert.alert('Error', 'Please enter an email address');
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(firestore, 'admins'), {
        email: newAdminEmail,
        addedBy: auth.currentUser.email,
        addedAt: serverTimestamp(),
        status: 'active'
      });
      setNewAdminEmail('');
      await loadAdmins();
      Alert.alert('Success', 'Admin added successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to add admin');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveAdmin = async (adminId) => {
    Alert.alert(
      'Remove Admin',
      'Are you sure you want to remove this admin?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              await deleteDoc(doc(firestore, 'admins', adminId));
              await loadAdmins();
              Alert.alert('Success', 'Admin removed successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to remove admin');
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  const permissionsList = [
    {
      key: 'userManagement',
      title: 'User Management',
      description: 'Create, edit, and delete user accounts',
      icon: 'account-group',
      color: '#4ECDC4',
      critical: true,
    },
    {
      key: 'contentModeration',
      title: 'Content Moderation',
      description: 'Review and moderate user-generated content',
      icon: 'shield-check',
      color: '#FF6B35',
      critical: true,
    },
    {
      key: 'systemSettings',
      title: 'System Settings',
      description: 'Modify application configuration and settings',
      icon: 'cog',
      color: '#45B7D1',
      critical: false,
    },
    {
      key: 'dataExport',
      title: 'Data Export',
      description: 'Export user data and system reports',
      icon: 'download',
      color: '#96CEB4',
      critical: false,
    },
    {
      key: 'analyticsAccess',
      title: 'Analytics Access',
      description: 'View detailed analytics and insights',
      icon: 'chart-line',
      color: '#FECA57',
      critical: false,
    },
    {
      key: 'backupRestore',
      title: 'Backup & Restore',
      description: 'Create backups and restore system data',
      icon: 'backup-restore',
      color: '#FF9FF3',
      critical: true,
    },
    {
      key: 'securityLogs',
      title: 'Security Logs',
      description: 'Access security logs and audit trails',
      icon: 'security',
      color: '#54A0FF',
      critical: false,
    },
    {
      key: 'apiAccess',
      title: 'API Access',
      description: 'Access to system APIs and integrations',
      icon: 'api',
      color: '#5F27CD',
      critical: false,
    },
  ];

  const togglePermission = (key) => {
    const permission = permissionsList.find(p => p.key === key);
    
    if (permission.critical && permissions[key]) {
      Alert.alert(
        'Critical Permission',
        `Disabling ${permission.title} may affect core functionality. Are you sure?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Disable',
            style: 'destructive',
            onPress: () => {
              setPermissions(prev => ({
                ...prev,
                [key]: !prev[key]
              }));
            }
          }
        ]
      );
    } else {
      setPermissions(prev => ({
        ...prev,
        [key]: !prev[key]
      }));
    }
  };

  const savePermissions = async () => {
    setLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      Alert.alert('Success', 'Permissions updated successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to update permissions');
    } finally {
      setLoading(false);
    }
  };

  const renderAdminItem = (admin, index) => (
    <Animated.View
      key={admin.id}
      style={[
        styles.enhancedAdminItem,
        {
          opacity: fadeAnim,
          transform: [
            { translateY: slideAnim },
            { scale: scaleAnim },
          ],
        },
      ]}
    >
      <View style={styles.adminIconContainer}>
        <Icon name="account-circle" size={28} color={COLORS.adminPrimary} />
      </View>
      <View style={styles.enhancedAdminInfo}>
        <Text style={styles.enhancedAdminEmail}>{admin.email}</Text>
        <Text style={styles.adminStatus}>
          Added by {admin.addedBy || 'System'}
        </Text>
        <View style={styles.statusBadge}>
          <View style={[styles.statusDot, { backgroundColor: COLORS.success }]} />
          <Text style={styles.statusText}>Active</Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.enhancedRemoveButton}
        onPress={() => handleRemoveAdmin(admin.id)}
        activeOpacity={0.7}
      >
        <Icon name="delete-outline" size={20} color={COLORS.error} />
      </TouchableOpacity>
    </Animated.View>
  );

  const renderPermissionCard = (permission) => (
    <Animated.View
      key={permission.key}
      style={[
        styles.permissionCard,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <View style={styles.permissionHeader}>
        <View style={[styles.permissionIcon, { backgroundColor: permission.color + '20' }]}>
          <Icon name={permission.icon} size={24} color={permission.color} />
        </View>
        <View style={styles.permissionInfo}>
          <View style={styles.titleRow}>
            <Text style={styles.permissionTitle}>{permission.title}</Text>
            {permission.critical && (
              <View style={styles.criticalBadge}>
                <Text style={styles.criticalText}>Critical</Text>
              </View>
            )}
          </View>
          <Text style={styles.permissionDescription}>{permission.description}</Text>
        </View>
        <Switch
          value={permissions[permission.key]}
          onValueChange={() => togglePermission(permission.key)}
          trackColor={{ false: COLORS.lightGray, true: permission.color + '40' }}
          thumbColor={permissions[permission.key] ? permission.color : COLORS.white}
          ios_backgroundColor={COLORS.lightGray}
        />
      </View>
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
          style={styles.enhancedHeader}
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
            <View style={styles.headerIcon}>
              <Icon name="shield-account" size={32} color={COLORS.white} />
            </View>
            <Text style={styles.enhancedTitle}>Admin Permissions</Text>
            <Text style={styles.enhancedSubtitle}>Manage user roles and system access</Text>
          </Animated.View>
        </LinearGradient>

        {/* Stats Overview */}
        <Animated.View
          style={[
            styles.statsContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {Object.values(permissions).filter(Boolean).length}
            </Text>
            <Text style={styles.statLabel}>Active Permissions</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {permissionsList.filter(p => p.critical && permissions[p.key]).length}
            </Text>
            <Text style={styles.statLabel}>Critical Active</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{admins.length}</Text>
            <Text style={styles.statLabel}>Total Admins</Text>
          </View>
        </Animated.View>



        {/* Permission Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Permission Settings</Text>
          <View style={styles.sectionContainer}>
            {permissionsList.map(renderPermissionCard)}
            
            <TouchableOpacity 
              style={styles.saveButton}
              onPress={savePermissions}
              activeOpacity={0.7}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <>
                  <Icon name="check" size={20} color={COLORS.white} />
                  <Text style={styles.saveButtonText}>Save Changes</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Current Admins List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Current Admins ({admins.length})</Text>
          <View style={styles.sectionContainer}>
            {admins.length > 0 ? (
              admins.map((admin, index) => renderAdminItem(admin, index))
            ) : (
              <Animated.View
                style={[
                  styles.emptyState,
                  {
                    opacity: fadeAnim,
                    transform: [{ scale: scaleAnim }],
                  },
                ]}
              >
                <Icon name="account-group-outline" size={48} color={COLORS.lightGray} />
                <Text style={styles.emptyStateText}>No admins found</Text>
                <Text style={styles.emptyStateSubtext}>Add your first admin to get started</Text>
              </Animated.View>
            )}
          </View>
        </View>
      </ScrollView>

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.adminPrimary} />
          <Text style={styles.loadingText}>Processing...</Text>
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
  addAdminSection: {
    padding: SIZES.padding,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  input: {
    ...FONTS.body3,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: SIZES.radius,
    padding: SIZES.base,
    marginBottom: SIZES.base,
    backgroundColor: COLORS.white,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.adminPrimary,
    padding: SIZES.base,
    borderRadius: SIZES.radius,
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  addButtonText: {
    ...FONTS.body3,
    color: COLORS.white,
    marginLeft: SIZES.base,
  },
  adminList: {
    padding: SIZES.padding,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: FONTS.bold,
    color: COLORS.adminPrimary,
    marginBottom: SIZES.base,
  },
  adminItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SIZES.base * 2,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    marginBottom: SIZES.base,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  adminInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  adminEmail: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: COLORS.black,
    marginLeft: SIZES.base,
  },
  removeButton: {
    padding: SIZES.base,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  // Enhanced styles for modern design
  enhancedHeader: {
    paddingTop: 10,
    paddingBottom: 20,
  },
  headerContent: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  headerIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SIZES.base * 2,
  },
  enhancedTitle: {
    fontSize: 24,
    fontFamily: FONTS.bold,
    color: COLORS.white,
    marginBottom: 4,
  },
  enhancedSubtitle: {
    fontSize: 16,
    fontFamily: FONTS.regular,
    color: COLORS.white,
    opacity: 0.9,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: SIZES.padding,
    marginBottom: SIZES.base * 2,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    padding: SIZES.base * 2,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: SIZES.base,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  statNumber: {
    fontSize: 24,
    fontFamily: FONTS.bold,
    color: COLORS.adminPrimary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: COLORS.gray,
  },
  enhancedAddAdminSection: {
    padding: SIZES.padding,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    marginHorizontal: SIZES.padding,
    marginBottom: SIZES.base * 2,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  enhancedInput: {
    fontSize: 16,
    fontFamily: FONTS.regular,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 12,
    padding: SIZES.base * 2,
    marginBottom: SIZES.base * 2,
    backgroundColor: COLORS.white,
  },
  enhancedAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.adminPrimary,
    padding: SIZES.base * 2,
    borderRadius: 12,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  enhancedAddButtonText: {
    fontSize: 16,
    fontFamily: FONTS.medium,
    color: COLORS.white,
    marginLeft: SIZES.base,
  },
  enhancedAdminItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SIZES.base * 2,
    borderRadius: 12,
    marginBottom: SIZES.base,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  enhancedAdminInfo: {
    flex: 1,
    marginLeft: SIZES.base * 2,
  },
  enhancedAdminEmail: {
    fontSize: 16,
    fontFamily: FONTS.medium,
    color: COLORS.black,
    marginBottom: 2,
  },
  enhancedRemoveButton: {
    padding: SIZES.base,
    backgroundColor: COLORS.error + '10',
    borderRadius: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: SIZES.base * 4,
  },
  emptyStateText: {
    fontSize: 18,
    fontFamily: FONTS.medium,
    color: COLORS.gray,
    marginTop: SIZES.base * 2,
  },
  emptyStateSubtext: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: COLORS.lightGray,
    textAlign: 'center',
    marginTop: SIZES.base,
  },
  loadingText: {
    fontSize: 16,
    fontFamily: FONTS.medium,
    color: COLORS.adminPrimary,
    marginTop: SIZES.base,
  },
  sectionContainer: {
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.base,
  },
});

export default AdminPermissions; 