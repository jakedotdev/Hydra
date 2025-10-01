import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Dimensions,
  Alert,
  Image,
  TextInput,
  Modal,
} from 'react-native';
import { useAuth } from '../../context/AdminAuthContext';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, FONTS, SIZES } from '../../constants/theme';
import LinearGradient from 'react-native-linear-gradient';
import { getStorage, ref as storageRef, getDownloadURL } from 'firebase/storage';
import { auth, firestore, database } from '../../config/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, getDocs, onSnapshot, doc, getDoc, addDoc } from 'firebase/firestore';
import { getDatabase, ref, onValue, get } from 'firebase/database';
import { formatDistanceToNow } from 'date-fns';
import { checkPotHealth } from '../../services/potService';
import { Card, Title, Paragraph, Button, IconButton } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

const StatCard = ({ title, value, icon, color, loading }) => (
  <View style={styles.statCard}>
    <View style={[styles.statIconContainer, { backgroundColor: `${color}20` }]}>
      <Icon name={icon} size={24} color={color} />
    </View>
    <View style={styles.statContent}>
      <Text style={styles.statTitle}>{String(title)}</Text>
      {loading ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <Text style={[styles.statValue, { color }]}>{String(value)}</Text>
      )}
    </View>
  </View>
);

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning!';
  if (hour < 18) return 'Good Afternoon!';
  return 'Good Evening!';
};

const DashboardScreen = ({ navigation }) => {
  const { signOut, user, refreshUserData } = useAuth();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalAdmins: 0,
    activeUsers: 0,
    totalPots: 0,
    activePots: 0,
    potHealth: {
      optimal: [],
      needsAttention: [],
      critical: [],
      unresponsive: [],
    },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  
  // Report Pot state
  const [selectedPot, setSelectedPot] = useState('');
  const [reportIssue, setReportIssue] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  
  // Custom Modal state
  const [showPotModal, setShowPotModal] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [showCustomIssueModal, setShowCustomIssueModal] = useState(false);
  const [potSearchText, setPotSearchText] = useState('');
  const [customIssueTypes, setCustomIssueTypes] = useState([]);
  const [newCustomIssue, setNewCustomIssue] = useState('');

  console.log('[HYDRA-ADMIN] DashboardScreen user:', user);

  // Early return if user role is not found
  if (!user || !user.role) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <Text style={{ color: 'red', fontSize: 18, textAlign: 'center', margin: 20 }}>
          User role not found. Please contact support or ensure your account is set up as an admin.
        </Text>
      </SafeAreaView>
    );
  }

  const loadProfileImage = useCallback(async () => {
    try {
      console.log('[HYDRA-ADMIN] Loading profile image for user:', user?.uid);
      if (!user?.uid) {
        console.log('[HYDRA-ADMIN] No user UID available');
        return;
      }
      
      // First try to get from admins collection (same as ProfileScreen)
      const adminDocRef = doc(firestore, 'admins', user.uid);
      const adminDoc = await getDoc(adminDocRef);
      if (adminDoc.exists()) {
        const adminData = adminDoc.data();
        console.log('[HYDRA-ADMIN] Admin data found:', Object.keys(adminData));
        
        if (adminData.imageBase64) {
          console.log('[HYDRA-ADMIN] Setting profile image from base64');
          setProfileImage(`data:image/jpeg;base64,${adminData.imageBase64}`);
          return;
        }
        if (adminData.photoURL) {
          console.log('[HYDRA-ADMIN] Setting profile image from photoURL:', adminData.photoURL);
          setProfileImage(adminData.photoURL);
          return;
        }
        console.log('[HYDRA-ADMIN] No profile image found in admin data');
      } else {
        console.log('[HYDRA-ADMIN] Admin document does not exist');
      }

      // If not in admins collection, try Firebase Storage (same path as ProfileScreen)
      try {
        console.log('[HYDRA-ADMIN] Trying Firebase Storage...');
        const imageRef = storageRef(getStorage(), `admin_profile_images/${user.uid}`);
        const url = await getDownloadURL(imageRef);
        console.log('[HYDRA-ADMIN] Setting profile image from storage:', url);
        setProfileImage(url);
      } catch (storageError) {
        // This is expected if no profile image exists
        console.log('[HYDRA-ADMIN] No profile image in storage:', storageError.message);
      }
    } catch (error) {
      console.log('[HYDRA-ADMIN] Error loading profile image:', error.message);
    }
  }, [user?.uid]);

  const loadStats = useCallback(async () => {
    try {
      console.log('[HYDRA-ADMIN] Starting loadStats...');
      setError(null);

      // Initialize fallback stats
      let newStats = {
        totalUsers: 0,
        totalAdmins: 1, // At least the current user
        activeUsers: 0,
        totalPots: 0,
        activePots: 0,
        potHealth: {
          optimal: [],
          needsAttention: [],
          critical: [],
          unresponsive: [],
        },
      };

      try {
        // Get users stats with timeout
        console.log('[HYDRA-ADMIN] Loading users...');
        const usersCollection = collection(firestore, 'users');
        const usersSnapshot = await Promise.race([
          getDocs(usersCollection),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Users query timeout')), 10000)
          )
        ]);
        
        console.log('[HYDRA-ADMIN] Users loaded:', usersSnapshot.size);
        
        // Count total regular users (excluding admins)
        const totalRegularUsers = usersSnapshot.docs.filter(doc => {
          const data = doc.data();
          return !data.role || data.role.toLowerCase() !== 'admin';
        }).length;

        // Count online users based on lastActivity (within last 5 minutes)
        const now = new Date();
        const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000); // 5 minutes ago
        
        const onlineUsers = usersSnapshot.docs.filter(doc => {
          const data = doc.data();
          // Skip admin users
          if (data.role && data.role.toLowerCase() === 'admin') {
            return false;
          }
          
          // Check if user has lastActivity and it's within the last 5 minutes
          if (data.lastActivity) {
            const lastActivity = new Date(data.lastActivity);
            return lastActivity >= fiveMinutesAgo;
          }
          
          // If no lastActivity field, consider them offline
          return false;
        }).length;

        newStats.totalUsers = totalRegularUsers;
        newStats.activeUsers = onlineUsers;

      } catch (usersError) {
        console.error('[HYDRA-ADMIN] Users loading error:', usersError.message);
        // Continue with fallback values
      }

      try {
        // Get admins stats with timeout
        console.log('[HYDRA-ADMIN] Loading admins...');
        const adminsCollection = collection(firestore, 'admins');
        const adminsSnapshot = await Promise.race([
          getDocs(adminsCollection),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Admins query timeout')), 10000)
          )
        ]);
        
        console.log('[HYDRA-ADMIN] Admins loaded:', adminsSnapshot.size);
        newStats.totalAdmins = Math.max(adminsSnapshot.size, 1); // At least 1 (current user)

      } catch (adminsError) {
        console.error('[HYDRA-ADMIN] Admins loading error:', adminsError.message);
        // Continue with fallback value (1)
      }

      try {
        // Get pots stats with timeout - try root level first
        console.log('[HYDRA-ADMIN] Loading pots from root...');
        const potsRef = ref(database, '/');
        
        // Simple approach using get instead of onValue
        const snapshot = await get(potsRef);
        
        const data = snapshot.val() || {};
        console.log('[HYDRA-ADMIN] Root data keys:', Object.keys(data));
        
        // Filter only the pot entries
        let potsArray = Object.entries(data)
          .filter(([key]) => key.startsWith('pot'))
          .map(([id, pot]) => ({
            id,
            ...pot,
          }));
        
        console.log('[HYDRA-ADMIN] Found pots:', potsArray.length);
        
        // If no pots found at root, try /pots path
        if (potsArray.length === 0) {
          try {
            console.log('[HYDRA-ADMIN] Trying /pots path...');
            const potsPathRef = ref(database, '/pots');
            const potsPathSnapshot = await get(potsPathRef);
            const potsPathData = potsPathSnapshot.val() || {};
            console.log('[HYDRA-ADMIN] Pots path data:', Object.keys(potsPathData));
            
            potsArray = Object.entries(potsPathData)
              .map(([id, pot]) => ({
                id,
                ...pot,
              }));
          } catch (potsPathError) {
            console.log('[HYDRA-ADMIN] Pots path error:', potsPathError.message);
          }
        }

        // Update pot stats
        const totalPots = potsArray.length;
        const activePots = potsArray.filter(pot => pot.occupied === true).length;
        
        console.log('[HYDRA-ADMIN] Pot stats - Total:', totalPots, 'Active:', activePots);
        console.log('[HYDRA-ADMIN] Pots details:', potsArray.map(pot => ({ id: pot.id, occupied: pot.occupied, plantId: pot.plantId })));
        
        newStats.totalPots = totalPots;
        newStats.activePots = activePots;

        // Classify pots based on sensor data
        const potHealth = {
          optimal: [],
          needsAttention: [],
          critical: [],
          unresponsive: [],
        };

        potsArray.forEach(pot => {
          // Check if pot has sensor data - more robust checks
          const hasTemperature = pot.temperature !== undefined && pot.temperature !== null && pot.temperature !== '';
          const hasSoilMoisture = pot.soilMoisture !== undefined && pot.soilMoisture !== null && pot.soilMoisture !== '';
          const hasHumidity = pot.humidity !== undefined && pot.humidity !== null && pot.humidity !== '';
          
          // Debug logging for each pot
          console.log(`[HYDRA-ADMIN] Pot ${pot.id} sensor data:`, {
            temperature: pot.temperature,
            soilMoisture: pot.soilMoisture,
            humidity: pot.humidity,
            hasTemperature,
            hasSoilMoisture,
            hasHumidity
          });
          
          // Check if all sensors have 0 values (should be unresponsive)
          const allSensorsZero = (hasTemperature && pot.temperature === 0) && 
                                (hasSoilMoisture && pot.soilMoisture === 0) && 
                                (hasHumidity && pot.humidity === 0);
          
          // Check if any sensor has 0 value (but not all)
          const hasZeroValue = (hasTemperature && pot.temperature === 0) || 
                              (hasSoilMoisture && pot.soilMoisture === 0) || 
                              (hasHumidity && pot.humidity === 0);
          
          // Check if all sensors have no values
          const hasNoValues = !hasTemperature && !hasSoilMoisture && !hasHumidity;
          
          console.log(`[HYDRA-ADMIN] Pot ${pot.id} classification:`, {
            allSensorsZero,
            hasZeroValue,
            hasNoValues,
            willBeClassifiedAs: hasNoValues || allSensorsZero ? 'unresponsive' : hasZeroValue ? 'critical' : 'optimal'
          });
          
          if (hasNoValues || allSensorsZero) {
            // All sensors have no values OR all sensors are 0 - Unresponsive
            potHealth.unresponsive.push(pot);
          } else if (hasZeroValue) {
            // Any sensor has 0 value (but not all) - Critical
            potHealth.critical.push(pot);
          } else {
            // All sensors have values and none are 0 - Optimal
            potHealth.optimal.push(pot);
          }
        });
        
        console.log('[HYDRA-ADMIN] Pot health classification:', {
          optimal: potHealth.optimal.length,
          critical: potHealth.critical.length,
          unresponsive: potHealth.unresponsive.length
        });
        
        newStats.potHealth = potHealth;
        
      } catch (potsError) {
        console.error('[HYDRA-ADMIN] Pots loading error:', potsError.message);
        // Continue with fallback values (0)
      }

      console.log('[HYDRA-ADMIN] Final stats:', newStats);
      setStats(newStats);

    } catch (error) {
      console.error('[HYDRA-ADMIN] loadStats error:', error);
      setError(`Failed to load dashboard: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load data on mount and set up periodic refresh for online users
  useEffect(() => {
    console.log('[HYDRA-ADMIN] Dashboard mounting...');
    
    // Set a maximum loading time
    const loadingTimeout = setTimeout(() => {
      console.log('[HYDRA-ADMIN] Loading timeout reached');
      setLoading(false);
      if (!error) {
        setError('Loading timeout - data may be incomplete');
      }
    }, 15000); // 15 seconds max loading time

    const loadInitialData = async () => {
      try {
        await Promise.all([
          loadStats(),
          loadProfileImage()
        ]);
      } catch (error) {
        console.error('[HYDRA-ADMIN] Error loading initial data:', error);
        setError(error.message);
      } finally {
        clearTimeout(loadingTimeout);
      }
    };

    loadInitialData();

    // Set up periodic refresh for online user count (every minute)
    const refreshInterval = setInterval(() => {
      console.log('[HYDRA-ADMIN] Refreshing online user count...');
      loadStats(); // This will update the online user count
    }, 60000); // 60 seconds

    return () => {
      clearTimeout(loadingTimeout);
      clearInterval(refreshInterval);
    };
  }, []); // Empty dependency array - only run once on mount

  // Separate useEffect for setting up listeners after initial load
  useEffect(() => {
    // Set up real-time listeners for users and admins immediately on mount
    console.log('[HYDRA-ADMIN] Setting up real-time listeners...');
    const usersCollection = collection(firestore, 'users');
    const unsubscribeUsers = onSnapshot(usersCollection, (snapshot) => {
      console.log('[HYDRA-ADMIN] Users updated, count:', snapshot.size);
      // Update only user-related stats without full reload
      const totalRegularUsers = snapshot.docs.filter(doc => {
        const data = doc.data();
        return !data.role || data.role.toLowerCase() !== 'admin';
      }).length;

      const fiveMinutesAgo = new Date();
      fiveMinutesAgo.setMinutes(fiveMinutesAgo.getMinutes() - 5);
      const onlineUsers = snapshot.docs.filter(doc => {
        const data = doc.data();
        const lastActivity = data.lastActivity?.toDate?.() || new Date(data.lastActivity);
        return (!data.role || data.role.toLowerCase() !== 'admin') && 
               lastActivity && 
               lastActivity > fiveMinutesAgo;
      }).length;

      setStats(prev => ({
        ...prev,
        totalUsers: totalRegularUsers,
        activeUsers: onlineUsers
      }));
    }, (error) => {
      console.error('[HYDRA-ADMIN] Users listener error:', error);
    });

    const adminsCollection = collection(firestore, 'admins');
    const unsubscribeAdmins = onSnapshot(adminsCollection, (snapshot) => {
      console.log('[HYDRA-ADMIN] Admins updated, count:', snapshot.size);
      setStats(prev => ({
        ...prev,
        totalAdmins: Math.max(snapshot.size, 1)
      }));
    }, (error) => {
      console.error('[HYDRA-ADMIN] Admins listener error:', error);
    });

    // Listen for profile image updates from admins collection
    let unsubscribeProfile;
    if (user?.uid) {
      const adminDocRef = doc(firestore, 'admins', user.uid);
      unsubscribeProfile = onSnapshot(adminDocRef, (doc) => {
        if (doc.exists()) {
          const adminData = doc.data();
          if (adminData.imageBase64) {
            console.log('[HYDRA-ADMIN] Profile image updated from base64');
            setProfileImage(`data:image/jpeg;base64,${adminData.imageBase64}`);
          } else if (adminData.photoURL) {
            console.log('[HYDRA-ADMIN] Profile image updated from photoURL');
            setProfileImage(adminData.photoURL);
          }
        }
      }, (error) => {
        console.error('[HYDRA-ADMIN] Profile image listener error:', error);
      });
    }

    return () => {
      unsubscribeUsers();
      unsubscribeAdmins();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, [user?.uid]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        loadStats(),
        loadProfileImage()
      ]);
    } catch (error) {
      console.error('[HYDRA-ADMIN] Refresh error:', error);
      setError(error.message);
    } finally {
      setRefreshing(false);
    }
  }, [loadStats, loadProfileImage]);

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
            } catch (error) {
              console.error('Error signing out:', error);
              setError(error.message);
            }
          },
        },
      ],
    );
  };

  const renderPotHealthTable = () => (
    <View style={styles.healthTableContainer}>
      <View style={styles.healthTableHeader}>
        <View style={[styles.healthTableColumn, { backgroundColor: `${COLORS.success}10` }]}>
          <View style={[styles.healthTableHeaderCell, { borderBottomColor: COLORS.success }]}>
            <Text style={[styles.healthTableHeaderText, { color: COLORS.success }]}>Optimal</Text>
            <Text style={styles.healthTableCount}>{String(stats.potHealth.optimal.length)}</Text>
          </View>
          <ScrollView style={styles.healthTableColumnContent}>
            {stats.potHealth.optimal.map((pot, index) => (
              <View key={pot.id} style={styles.healthTableRow}>
                <Text style={styles.healthTablePotName}>
                  {String(pot.name || `Pot ${pot.id.replace('pot', '')}`)}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>

        <View style={[styles.healthTableColumn, { backgroundColor: `${COLORS.error}10` }]}>
          <View style={[styles.healthTableHeaderCell, { borderBottomColor: COLORS.error }]}>
            <Text style={[styles.healthTableHeaderText, { color: COLORS.error }]}>Critical</Text>
            <Text style={styles.healthTableCount}>{String(stats.potHealth.critical.length)}</Text>
          </View>
          <ScrollView style={styles.healthTableColumnContent}>
            {stats.potHealth.critical.map((pot, index) => (
              <View key={pot.id} style={styles.healthTableRow}>
                <Text style={styles.healthTablePotName}>
                  {String(pot.name || `Pot ${pot.id.replace('pot', '')}`)}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>

        <View style={[styles.healthTableColumn, { backgroundColor: '#F5F5F5' }]}>
          <View style={[styles.healthTableHeaderCell, { borderBottomColor: '#E0E0E0' }]}>
            <Text style={[styles.healthTableHeaderText, { color: '#9E9E9E' }]}>Unresponsive</Text>
            <Text style={[styles.healthTableCount, { color: '#9E9E9E' }]}>{String(stats.potHealth.unresponsive.length)}</Text>
          </View>
          <ScrollView style={styles.healthTableColumnContent}>
            {stats.potHealth.unresponsive.map((pot, index) => (
              <View key={pot.id} style={[styles.healthTableRow, { backgroundColor: '#F5F5F5' }]}>
                <Text style={[styles.healthTablePotName, { color: '#9E9E9E' }]}>
                  {String(pot.name || `Pot ${pot.id.replace('pot', '')}`)}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </View>
  );

  const renderReportPotSection = () => {
    // Get all pots for the dropdown
    const allPots = [
      ...stats.potHealth.optimal,
      ...stats.potHealth.critical,
      ...stats.potHealth.unresponsive
    ];

    const issueTypes = [
      'Sensor malfunction',
      'Watering system issue',
      'Connectivity problem',
      'Hardware failure',
      'Other'
    ];

    const handleSubmitReport = async () => {
      if (!selectedPot || !reportIssue || !reportDescription.trim()) {
        Alert.alert('Error', 'Please fill in all fields');
        return;
      }

      setSubmittingReport(true);
      try {
        const reportData = {
          potId: selectedPot,
          issue: reportIssue,
          description: reportDescription,
          reportedBy: user?.displayName || user?.email || 'Unknown Admin',
          reportedAt: new Date().toISOString(),
          status: 'pending',
          adminId: user?.uid
        };

        // Save to Firestore
        const reportsCollection = collection(firestore, 'potReports');
        await addDoc(reportsCollection, reportData);

        Alert.alert(
          'Success',
          'Pot issue reported successfully. Our team will review it shortly.',
          [{ text: 'OK', onPress: () => {
            setSelectedPot('');
            setReportIssue('');
            setReportDescription('');
          }}]
        );
      } catch (error) {
        console.error('[HYDRA-ADMIN] Error submitting report:', error);
        Alert.alert('Error', 'Failed to submit report. Please try again.');
      } finally {
        setSubmittingReport(false);
      }
    };

    return (
      <View style={styles.reportSection}>
        <View style={styles.reportCard}>
          <Text style={styles.reportSubtitle}>
            Report issues with specific pots for maintenance and support
          </Text>

          {/* Pot Selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Select Pot</Text>
            <View style={styles.dropdownContainer}>
              <TouchableOpacity
                style={styles.dropdownButton}
                onPress={() => setShowPotModal(true)}
              >
                <Text style={[styles.dropdownText, !selectedPot && styles.placeholderText]}>
                  {selectedPot ? 
                    allPots.find(p => p.id === selectedPot)?.name || `Pot ${selectedPot.replace('pot', '')}` :
                    'Select a pot'
                  }
                </Text>
                <Icon name="chevron-down" size={20} color={COLORS.gray} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Issue Type Selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Issue Type</Text>
            <View style={styles.dropdownContainer}>
              <TouchableOpacity
                style={styles.dropdownButton}
                onPress={() => setShowIssueModal(true)}
              >
                <Text style={[styles.dropdownText, !reportIssue && styles.placeholderText]}>
                  {reportIssue || 'Select issue type'}
                </Text>
                <Icon name="chevron-down" size={20} color={COLORS.gray} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Description Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Description</Text>
            <TextInput
              style={styles.textArea}
              placeholder="Describe the issue in detail..."
              placeholderTextColor={COLORS.gray}
              value={reportDescription}
              onChangeText={setReportDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, submittingReport && styles.submitButtonDisabled]}
            onPress={handleSubmitReport}
            disabled={submittingReport}
          >
            {submittingReport ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <>
                <Icon name="send" size={20} color={COLORS.white} />
                <Text style={styles.submitButtonText}>Submit Report</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Custom Pot Selection Modal
  const renderPotSelectionModal = () => {
    const allPots = [
      ...stats.potHealth.optimal,
      ...stats.potHealth.critical,
      ...stats.potHealth.unresponsive
    ];

    const filteredPots = allPots.filter(pot => 
      (pot.name || `Pot ${pot.id.replace('pot', '')}`)
        .toLowerCase()
        .includes(potSearchText.toLowerCase())
    );

    return (
      <Modal
        visible={showPotModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowPotModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <LinearGradient
              colors={[COLORS.adminPrimary, '#81C784']}
              style={styles.modalHeader}
            >
              <Text style={styles.modalTitle}>Select Pot</Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowPotModal(false)}
              >
                <Icon name="close" size={24} color={COLORS.white} />
              </TouchableOpacity>
            </LinearGradient>
            
            <View style={styles.modalContent}>
              {/* Search Bar */}
              <View style={styles.searchContainer}>
                <Icon name="magnify" size={20} color={COLORS.gray} style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search pots..."
                  placeholderTextColor={COLORS.gray}
                  value={potSearchText}
                  onChangeText={setPotSearchText}
                />
                {potSearchText.length > 0 && (
                  <TouchableOpacity
                    style={styles.clearSearchButton}
                    onPress={() => setPotSearchText('')}
                  >
                    <Icon name="close-circle" size={20} color={COLORS.gray} />
                  </TouchableOpacity>
                )}
              </View>

              {/* Pot List */}
              <ScrollView style={styles.potListContainer}>
                {filteredPots.length > 0 ? (
                  filteredPots.map((pot, index) => (
                    <TouchableOpacity
                      key={pot.id}
                      style={[
                        styles.potItem,
                        selectedPot === pot.id && styles.potItemSelected
                      ]}
                      onPress={() => {
                        setSelectedPot(pot.id);
                        setShowPotModal(false);
                        setPotSearchText('');
                      }}
                    >
                      <View style={styles.potItemContent}>
                        <Icon 
                          name="pot" 
                          size={20} 
                          color={selectedPot === pot.id ? COLORS.white : COLORS.adminPrimary} 
                        />
                        <Text style={[
                          styles.potItemText,
                          selectedPot === pot.id && styles.potItemTextSelected
                        ]}>
                          {pot.name || `Pot ${pot.id.replace('pot', '')}`}
                        </Text>
                      </View>
                      {selectedPot === pot.id && (
                        <Icon name="check-circle" size={20} color={COLORS.white} />
                      )}
                    </TouchableOpacity>
                  ))
                ) : (
                  <View style={styles.noResultsContainer}>
                    <Icon name="pot-off" size={48} color={COLORS.gray} />
                    <Text style={styles.noResultsText}>No pots found</Text>
                    <Text style={styles.noResultsSubtext}>Try adjusting your search</Text>
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  // Custom Issue Type Selection Modal
  const renderIssueTypeModal = () => {
    const issueTypes = [
      { id: 'sensor', text: '🔧 Sensor malfunction', value: 'Sensor malfunction' },
      { id: 'watering', text: '💧 Watering system issue', value: 'Watering system issue' },
      { id: 'connectivity', text: '📡 Connectivity problem', value: 'Connectivity problem' },
      { id: 'hardware', text: '⚙️ Hardware failure', value: 'Hardware failure' },
      { id: 'power', text: '🔋 Power supply issue', value: 'Power supply issue' },
      { id: 'plant', text: '🌱 Plant health concern', value: 'Plant health concern' },
    ];

    return (
      <Modal
        visible={showIssueModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowIssueModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <LinearGradient
              colors={[COLORS.adminPrimary, '#81C784']}
              style={styles.modalHeader}
            >
              <Text style={styles.modalTitle}>Select Issue Type</Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowIssueModal(false)}
              >
                <Icon name="close" size={24} color={COLORS.white} />
              </TouchableOpacity>
            </LinearGradient>
            
            <View style={styles.modalContent}>
              <Text style={styles.modalSubtitle}>
                Choose the type of issue you're experiencing:
              </Text>

              <ScrollView style={styles.issueListContainer}>
                {/* Predefined Issue Types */}
                {issueTypes.map((issue) => (
                  <TouchableOpacity
                    key={issue.id}
                    style={[
                      styles.issueItem,
                      reportIssue === issue.value && styles.issueItemSelected
                    ]}
                    onPress={() => {
                      setReportIssue(issue.value);
                      setShowIssueModal(false);
                    }}
                  >
                    <View style={styles.issueItemContent}>
                      <Text style={[
                        styles.issueItemText,
                        reportIssue === issue.value && styles.issueItemTextSelected
                      ]}>
                        {issue.text}
                      </Text>
                    </View>
                    {reportIssue === issue.value && (
                      <Icon name="check-circle" size={20} color={COLORS.white} />
                    )}
                  </TouchableOpacity>
                ))}

                {/* Custom Issue Types Section */}
                {customIssueTypes.length > 0 && (
                  <View style={styles.customSectionHeader}>
                    <Text style={styles.customSectionTitle}>Custom Issue Types</Text>
                  </View>
                )}

                {/* Custom Issue Types */}
                {customIssueTypes.map((customIssue, index) => (
                  <TouchableOpacity
                    key={`custom-${index}`}
                    style={[
                      styles.issueItem,
                      styles.customIssueItemInList,
                      reportIssue === customIssue && styles.issueItemSelected
                    ]}
                    onPress={() => {
                      setReportIssue(customIssue);
                      setShowIssueModal(false);
                    }}
                  >
                    <View style={styles.issueItemContent}>
                      <Text style={[
                        styles.issueItemText,
                        reportIssue === customIssue && styles.issueItemTextSelected
                      ]}>
                        🆕 {customIssue}
                      </Text>
                    </View>
                    {reportIssue === customIssue && (
                      <Icon name="check-circle" size={20} color={COLORS.white} />
                    )}
                  </TouchableOpacity>
                ))}

                {/* Add Custom Issue Type Button */}
                <TouchableOpacity
                  style={styles.customIssueItem}
                  onPress={() => {
                    setShowCustomIssueModal(true);
                  }}
                >
                  <View style={styles.customIssueContent}>
                    <Icon name="plus-circle" size={20} color={COLORS.adminPrimary} />
                    <Text style={styles.customIssueText}>Add custom issue type</Text>
                  </View>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  // Custom Input Modal for Adding Custom Issue Type
  const renderCustomIssueInputModal = () => {
    const handleAddCustomIssue = () => {
      if (newCustomIssue && newCustomIssue.trim()) {
        const trimmedIssue = newCustomIssue.trim();
        if (!customIssueTypes.includes(trimmedIssue)) {
          setCustomIssueTypes(prev => [...prev, trimmedIssue]);
          setReportIssue(trimmedIssue);
          setNewCustomIssue('');
          setShowCustomIssueModal(false);
          setShowIssueModal(false);
        } else {
          Alert.alert('Duplicate', 'This issue type already exists.');
        }
      } else {
        Alert.alert('Error', 'Please enter a valid issue type.');
      }
    };

    return (
      <Modal
        visible={showCustomIssueModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowCustomIssueModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <LinearGradient
              colors={[COLORS.adminPrimary, '#81C784']}
              style={styles.modalHeader}
            >
              <Text style={styles.modalTitle}>Add Custom Issue Type</Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowCustomIssueModal(false)}
              >
                <Icon name="close" size={24} color={COLORS.white} />
              </TouchableOpacity>
            </LinearGradient>
            
            <View style={styles.modalContent}>
              <Text style={styles.modalSubtitle}>
                Enter your custom issue type:
              </Text>

              <TextInput
                style={styles.customIssueInput}
                placeholder="e.g., Network connectivity issue"
                placeholderTextColor={COLORS.gray}
                value={newCustomIssue}
                onChangeText={setNewCustomIssue}
                autoFocus={true}
                returnKeyType="done"
                onSubmitEditing={handleAddCustomIssue}
              />

              <View style={styles.customIssueButtonContainer}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => {
                    setNewCustomIssue('');
                    setShowCustomIssueModal(false);
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.addButton, !newCustomIssue.trim() && styles.addButtonDisabled]}
                  onPress={handleAddCustomIssue}
                  disabled={!newCustomIssue.trim()}
                >
                  <Text style={styles.addButtonText}>Add Issue Type</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  // Show error state
  if (error && !loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Icon name="alert-circle" size={64} color={COLORS.error} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity 
            style={styles.retryButton} 
            onPress={() => {
              setError(null);
              setLoading(true);
              loadStats();
            }}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />
      <LinearGradient
        colors={[COLORS.adminPrimary, '#81C784']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.headerSubtitle}>{String(getGreeting())}</Text>
            <Text style={styles.headerTitle}>{String(user?.displayName || 'Admin')}</Text>
          </View>
          <TouchableOpacity
            style={styles.profileImageOuterContainer}
            onPress={() => navigation.navigate('ProfileTab')}
          >
            <View style={styles.profileImageContainer}>
              {profileImage ? (
                <Image
                  source={{ uri: profileImage }}
                  style={styles.profileImage}
                  onError={(error) => console.log('[HYDRA-ADMIN] Profile image error:', error)}
                  onLoad={() => console.log('[HYDRA-ADMIN] Profile image loaded successfully')}
                />
              ) : (
                <View style={styles.profileImagePlaceholder}>
                  <Icon name="account" size={25} color={COLORS.white} />
                </View>
              )}
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.quickStats}>
          <View style={styles.statItem}>
            <Icon name="account-group" size={24} color={COLORS.white} />
            <Text style={styles.statValue}>{String(stats.totalUsers)}</Text>
            <Text style={styles.statLabel}>Users</Text>
          </View>
          <View style={styles.statItem}>
            <Icon name="shield-account" size={24} color={COLORS.white} />
            <Text style={styles.statValue}>{String(stats.totalAdmins)}</Text>
            <Text style={styles.statLabel}>Admins</Text>
          </View>
          <View style={styles.statItem}>
            <Icon name="pot" size={24} color={COLORS.white} />
            <Text style={styles.statValue}>{String(stats.totalPots)}</Text>
            <Text style={styles.statLabel}>Pots</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>System Overview</Text>
          <View style={styles.statsGrid}>
            <StatCard
              title="Online Users"
              value={stats.activeUsers}
              icon="account-check"
              color={COLORS.success}
              loading={loading}
            />
            <StatCard
              title="Active Pots"
              value={stats.activePots}
              icon="pot"
              color={COLORS.success}
              loading={loading}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pot Health Status</Text>
          {renderPotHealthTable()}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Report Pot Issue</Text>
          {renderReportPotSection()}
        </View>
      </ScrollView>

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.adminPrimary} />
          <Text style={styles.loadingText}>Loading dashboard data...</Text>
        </View>
      )}

      {/* Custom Modals */}
      {renderPotSelectionModal()}
      {renderIssueTypeModal()}
      {renderCustomIssueInputModal()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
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
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    ...FONTS.h1,
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 24,
    letterSpacing: 0.3,
  },
  headerSubtitle: {
    ...FONTS.body2,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 2,
    fontSize: 14,
  },
  profileImageOuterContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    padding: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  profileImageContainer: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
  },
  profileImagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 32,
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 16,
    paddingVertical: SIZES.paddingSmall,
    paddingHorizontal: SIZES.paddingSmall,
    margin: SIZES.padding,
    marginTop: 0,
    elevation: 0,
    shadowOpacity: 0,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
    paddingVertical: SIZES.paddingSmall,
  },
  statValue: {
    ...FONTS.h2,
    color: COLORS.white,
    marginBottom: 1,
    fontSize: 20,
    fontWeight: '800',
  },
  statLabel: {
    ...FONTS.body4,
    color: COLORS.white,
    fontWeight: '500',
    fontSize: 11,
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 12,
  },
  sectionTitle: {
    ...FONTS.h3,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginBottom: 8,
    fontWeight: '800',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -SIZES.marginSmall,
  },
  statCard: {
    flex: 1,
    minWidth: width / 2 - SIZES.padding * 2,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SIZES.paddingSmall,
    margin: SIZES.marginSmall,
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SIZES.marginSmall,
  },
  statContent: {
    flex: 1,
  },
  statTitle: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    marginBottom: 2,
    fontSize: 12,
  },
  healthTableContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 8,
    overflow: 'hidden',
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  healthTableHeader: {
    flexDirection: 'row',
    height: 250,
  },
  healthTableColumn: {
    flex: 1,
    borderRightWidth: 0.5,
    borderRightColor: 'rgba(36, 35, 35, 0.05)',
  },
  healthTableHeaderCell: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderBottomWidth: 1,
    backgroundColor: COLORS.white,
    justifyContent: 'space-between',
  },
  healthTableHeaderText: {
    ...FONTS.body4,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  healthTableCount: {
    ...FONTS.body4,
    fontSize: 11,
    color: COLORS.textSecondary,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
    marginLeft: 4,
  },
  healthTableColumnContent: {
    flex: 1,
  },
  healthTableRow: {
    padding: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  healthTablePotName: {
    ...FONTS.body4,
    color: COLORS.textPrimary,
    fontSize: 11,
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.padding,
  },
  errorText: {
    ...FONTS.body2,
    color: COLORS.error,
    textAlign: 'center',
    marginVertical: SIZES.padding,
    fontSize: 14,
  },
  retryButton: {
    backgroundColor: COLORS.adminPrimary,
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.base,
    borderRadius: 12,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },
  retryButtonText: {
    ...FONTS.body3,
    color: COLORS.white,
    fontWeight: '500',
    fontSize: 14,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    marginTop: 10,
    fontSize: 14,
  },
  // Report Pot Section Styles
  reportSection: {
    marginTop: 8,
  },
  reportCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: SIZES.padding * 1.2,
    elevation: 3,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
  reportTitle: {
    ...FONTS.h3,
    fontSize: 18,
    color: COLORS.textPrimary,
    marginBottom: 4,
    fontWeight: '700',
  },
  reportSubtitle: {
    ...FONTS.body4,
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SIZES.padding * 1.5,
    lineHeight: 20,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: SIZES.padding * 1.2,
  },
  inputLabel: {
    ...FONTS.body4,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginBottom: 8,
    fontWeight: '600',
  },
  dropdownContainer: {
    borderWidth: 1.5,
    borderColor: '#E5E5EA',
    borderRadius: 10,
    backgroundColor: COLORS.white,
    elevation: 1,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.padding * 1.2,
    paddingVertical: 14,
  },
  dropdownText: {
    ...FONTS.body4,
    fontSize: 15,
    color: COLORS.textPrimary,
    flex: 1,
  },
  placeholderText: {
    color: COLORS.gray,
    fontStyle: 'italic',
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingHorizontal: SIZES.padding * 1.2,
    paddingVertical: 14,
    fontSize: 15,
    color: COLORS.textPrimary,
    fontFamily: FONTS.regular,
    minHeight: 120,
    textAlignVertical: 'top',
    backgroundColor: COLORS.white,
  },
  submitButton: {
    backgroundColor: COLORS.adminPrimary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: SIZES.padding * 1.5,
    borderRadius: 10,
    marginTop: 12,
    elevation: 3,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  submitButtonDisabled: {
    backgroundColor: COLORS.gray,
    opacity: 0.6,
  },
  submitButtonText: {
    ...FONTS.body3,
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 15,
    marginLeft: 10,
  },
  // Custom Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '90%',
    maxHeight: '80%',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.padding * 1.5,
    paddingVertical: SIZES.padding,
  },
  modalTitle: {
    ...FONTS.h3,
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '700',
  },
  modalCloseButton: {
    padding: 4,
  },
  modalContent: {
    padding: SIZES.padding * 1.5,
  },
  modalSubtitle: {
    ...FONTS.body4,
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SIZES.padding,
    lineHeight: 20,
  },
  // Search Styles
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    paddingHorizontal: SIZES.padding,
    paddingVertical: 12,
    marginBottom: SIZES.padding,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    fontFamily: FONTS.regular,
  },
  clearSearchButton: {
    padding: 4,
  },
  // Pot List Styles
  potListContainer: {
    maxHeight: 300,
  },
  potItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SIZES.padding,
    paddingHorizontal: SIZES.padding,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  potItemSelected: {
    backgroundColor: COLORS.adminPrimary,
    borderColor: COLORS.adminPrimary,
  },
  potItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  potItemText: {
    ...FONTS.body4,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginLeft: 12,
    fontWeight: '500',
  },
  potItemTextSelected: {
    color: COLORS.white,
    fontWeight: '600',
  },
  // Issue List Styles
  issueListContainer: {
    maxHeight: 400,
  },
  issueItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SIZES.padding,
    paddingHorizontal: SIZES.padding,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  issueItemSelected: {
    backgroundColor: COLORS.adminPrimary,
    borderColor: COLORS.adminPrimary,
  },
  issueItemContent: {
    flex: 1,
  },
  issueItemText: {
    ...FONTS.body4,
    fontSize: 15,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  issueItemTextSelected: {
    color: COLORS.white,
    fontWeight: '600',
  },
  // Custom Issue Styles
  customIssueItem: {
    paddingVertical: SIZES.padding,
    paddingHorizontal: SIZES.padding,
    borderRadius: 12,
    marginTop: 8,
    backgroundColor: '#E8F5E8',
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  customIssueContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  customIssueText: {
    ...FONTS.body4,
    fontSize: 15,
    color: COLORS.adminPrimary,
    marginLeft: 8,
    fontWeight: '600',
  },
  // Custom Issue Type Section Styles
  customSectionHeader: {
    marginTop: SIZES.padding,
    marginBottom: SIZES.padding / 2,
    paddingHorizontal: SIZES.padding,
  },
  customSectionTitle: {
    ...FONTS.body4,
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  customIssueItemInList: {
    backgroundColor: '#F0F8FF',
    borderColor: '#B3D9FF',
  },
  // Custom Issue Input Modal Styles
  customIssueInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    paddingHorizontal: SIZES.padding * 1.2,
    paddingVertical: 14,
    fontSize: 15,
    color: COLORS.textPrimary,
    fontFamily: FONTS.regular,
    backgroundColor: COLORS.white,
    marginBottom: SIZES.padding * 1.5,
  },
  customIssueButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SIZES.padding,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: SIZES.padding,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.gray,
    backgroundColor: COLORS.white,
    alignItems: 'center',
  },
  cancelButtonText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontWeight: '600',
    fontSize: 14,
  },
  addButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: SIZES.padding,
    borderRadius: 8,
    backgroundColor: COLORS.adminPrimary,
    alignItems: 'center',
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  addButtonDisabled: {
    backgroundColor: COLORS.gray,
    opacity: 0.6,
  },
  addButtonText: {
    ...FONTS.body3,
    color: COLORS.white,
    fontWeight: '600',
    fontSize: 14,
  },
  // No Results Styles
  noResultsContainer: {
    alignItems: 'center',
    paddingVertical: SIZES.padding * 2,
  },
  noResultsText: {
    ...FONTS.body3,
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: 12,
    fontWeight: '600',
  },
  noResultsSubtext: {
    ...FONTS.body4,
    fontSize: 14,
    color: COLORS.gray,
    marginTop: 4,
  },
});

export default DashboardScreen;