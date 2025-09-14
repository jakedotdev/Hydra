import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Image,
  TextInput,
  Alert,
  Modal,
  FlatList,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import { COLORS, SIZES, FONTS, SHADOWS } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import PlantCard from '../../components/PlantCard';
import PlantImage from '../../components/PlantImage';
import { 
  subscribePlantSensorData, 
  getUserPlants, 
  subscribeToActivePumps,
  triggerManualWatering,
  stopWatering 
} from '../../services/databaseService';
import { getAuth } from 'firebase/auth';
import { getFirestore, collection, query, where, getDocs, addDoc, orderBy, limit } from 'firebase/firestore';
import { getDatabase, ref, get, set, push } from 'firebase/database';

const HomeScreen = ({ navigation }) => {
  const { user, userProfile } = useAuth();
  const [plants, setPlants] = useState([]);
  const [sensorData, setSensorData] = useState({});
  const [refreshing, setRefreshing] = useState(false);
  const [profileImageKey, setProfileImageKey] = useState(0);
  const [plantImageKeys, setPlantImageKeys] = useState({});
  const [loading, setLoading] = useState(true);
  const [activePumpsCount, setActivePumpsCount] = useState(0);
  const [wateringSettings, setWateringSettings] = useState({
    duration: '1', // Default 1 second
    volume: '50', // Default 50ml
    isTimeBased: false, // false = duration based, true = volume based
  });
  const [isWatering, setIsWatering] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showPlantSelectionModal, setShowPlantSelectionModal] = useState(false);
  const [selectedPlants, setSelectedPlants] = useState([]);
  const [wateringHistory, setWateringHistory] = useState([]);

  // Load user plants on component mount
  useEffect(() => {
    loadUserPlants();
  }, [user]);

  // Update plant image keys when plants change
  useEffect(() => {
    const newKeys = {};
    plants.forEach(plant => {
      // Create a unique key based on the plant's image data
      newKeys[plant.id] = `${plant.id}-${plant.imageBase64 ? plant.imageBase64.substring(0, 10) : 'no-image'}`;
    });
    setPlantImageKeys(newKeys);
  }, [plants]);

  // Load sensor data for each plant
  useEffect(() => {
    if (plants.length === 0) return;

    const unsubscribes = plants.map(plant => {
      if (plant.potId) {
        return subscribePlantSensorData(plant.potId, (data) => {
          setSensorData(prev => ({
            ...prev,
            [plant.id]: data
          }));
        });
      }
      return null;
    }).filter(Boolean);

    // Cleanup subscriptions on unmount
    return () => {
      unsubscribes.forEach(unsubscribe => unsubscribe());
    };
  }, [plants]);

  // Subscribe to active pumps count
  useEffect(() => {
    const unsubscribe = subscribeToActivePumps((count) => {
      setActivePumpsCount(count);
    });

    return () => unsubscribe();
  }, []);

  // Load watering history
  useEffect(() => {
    if (!user) return;

    const loadWateringHistory = async () => {
      try {
        const wateringHistoryCollection = collection(getFirestore(), 'users', user.uid, 'wateringHistory');
        const q = query(
          wateringHistoryCollection,
          orderBy('startTime', 'desc'),
          limit(20)
        );
        const querySnapshot = await getDocs(q);
        const history = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        console.log('Loaded watering history:', history.length, 'records');
        setWateringHistory(history);
      } catch (error) {
        console.error('Error loading watering history:', error);
      }
    };

    loadWateringHistory();
  }, [user]);

  const loadUserPlants = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const userPlants = await getUserPlants(user.uid);
      console.log('Loaded plants:', userPlants); // Debug log
      setPlants(userPlants);
    } catch (error) {
      console.error('Error loading user plants:', error);
      // Fallback to default plants if there's an error
      setPlants([]);
    } finally {
      setLoading(false);
    }
  };

  // Refresh profile image when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      // Force re-render of profile image by updating key
      setProfileImageKey(prev => prev + 1);
      // Reload plants when screen comes into focus (in case plants were added/edited)
      loadUserPlants();
    }, [])
  );

  // Handle refresh
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadUserPlants();
    } catch (error) {
      console.error('Error refreshing plants:', error);
    } finally {
      setRefreshing(false);
    }
  };

  // Navigate to plant edit screen
  const handlePlantPress = (plant) => {
    navigation.navigate('EditPlant', { 
      plant,
      onPlantUpdate: () => {
        // Reload plants when returning from edit screen
        loadUserPlants();
      }
    });
  };

  // Get greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();

    if (hour < 12) {
      return 'Good Morning !';
    } else if (hour < 18) {
      return 'Good Afternoon !';
    } else {
      return 'Good Evening !';
    }
  };

  // Count plants that need attention
  const getPlantsNeedingAttention = () => {
    return plants.filter(plant => {
      const data = sensorData[plant.id];
      if (!data || !plant.conditions) return false;

      const { soilMoisture, temperature, humidity } = data;
      const { conditions } = plant;

      // Check if any condition is outside the optimal range
      const soilOutOfRange = soilMoisture < conditions.soilMoisture.min || soilMoisture > conditions.soilMoisture.max;
      const tempOutOfRange = temperature < conditions.temperature.min || temperature > conditions.temperature.max;
      const humidityOutOfRange = humidity < conditions.humidity.min || humidity > conditions.humidity.max;

      return soilOutOfRange || tempOutOfRange || humidityOutOfRange;
    }).length;
  };

  // Calculate equivalent values
  const calculateEquivalent = (value, isTimeBased) => {
    // Base flow rate is 50 ml/s
    const mlPerSecond = 50;
    if (isTimeBased) {
      // If input is time (seconds), calculate volume (ml)
      return Math.round(value * mlPerSecond);
    } else {
      // If input is volume (ml), calculate time (seconds)
      return Math.round(value / mlPerSecond);
    }
  };

  // Handle select all plants
  const handleSelectAll = () => {
    if (selectedPlants.length === plants.length) {
      setSelectedPlants([]);
    } else {
      setSelectedPlants(plants.map(plant => plant.id));
    }
  };

  // Get pump status from pot
  const getPumpStatusFromPot = async (potId) => {
    try {
      const db = getDatabase();
      const potRef = ref(db, `history/${potId}`);
      const snapshot = await get(potRef);
      
      if (snapshot.exists()) {
        const potData = snapshot.val();
        return {
          pumpId: potId, // The pot ID is the pump ID
          isPumpOn: potData.pump || false,
          manualWatering: potData.manualWatering || false
        };
      }
      return null;
    } catch (error) {
      console.error('Error getting pump status from pot:', error);
      return null;
    }
  };

  // Control pump
  const controlPump = async (potId, turnOn) => {
    try {
      const db = getDatabase();
      const potRef = ref(db, potId);
      
      // First get the current data
      const snapshot = await get(potRef);
      if (!snapshot.exists()) {
        console.error('Pot data not found:', potId);
        return false;
      }

      const currentData = snapshot.val();
      const now = new Date().toISOString();
      
      // Create update object with only the fields we want to change
      const updateData = {
        pump: turnOn,
        manualWatering: turnOn
      };

      // Only add timestamps if they exist in current data
      if (turnOn) {
        updateData.lastWateringStart = now;
      } else if (currentData.lastWateringStart) {
        updateData.lastWateringTime = now;

        // Record watering history in RTDB when turning off the pump
        const wateringHistoryRef = ref(db, `${potId}/wateringHistory`);
        const newHistoryEntry = {
          timestamp: now,
          method: 'manual',
          duration: wateringSettings.isTimeBased ? 0 : parseInt(wateringSettings.duration),
          volume: wateringSettings.isTimeBased ? parseInt(wateringSettings.volume) : 0
        };
        await push(wateringHistoryRef, newHistoryEntry);

        // Record watering history in Firestore
        const auth = getAuth();
        const firestore = getFirestore();
        const wateringHistoryCollection = collection(firestore, 'users', auth.currentUser.uid, 'wateringHistory');
        
        // Calculate actual duration from timestamps
        const startTime = new Date(currentData.lastWateringStart);
        const endTime = new Date(now);
        const actualDuration = Math.round((endTime - startTime) / 1000); // Convert to seconds

        // Calculate volume based on duration (using 50 ml/s flow rate)
        const volumePerSecond = 50;
        const actualVolume = Math.round(actualDuration * volumePerSecond);

        await addDoc(wateringHistoryCollection, {
          createdAt: now,
          startTime: currentData.lastWateringStart,
          endTime: now,
          method: 'manual',
          plantId: currentData.plantId,
          potId: potId,
          duration: actualDuration,
          volume: actualVolume,
          targetDuration: wateringSettings.isTimeBased ? 0 : parseInt(wateringSettings.duration),
          targetVolume: wateringSettings.isTimeBased ? parseInt(wateringSettings.volume) : 0,
          soilMoistureBefore: currentData.soilMoisture || 0,
          soilMoistureAfter: currentData.soilMoisture || 0,
          status: 'completed',
          userId: auth.currentUser.uid
        });
      }

      // Update the database with only the changed fields
      await set(potRef, {
        ...currentData,
        ...updateData
      });

      console.log(`Pump ${turnOn ? 'started' : 'stopped'} for pot:`, potId);
      return true;
    } catch (error) {
      console.error('Error controlling pump:', error);
      return false;
    }
  };

  // Start manual watering
  const startManualWatering = async () => {
    if (selectedPlants.length === 0) {
      Alert.alert('Error', 'Please select at least one plant to water');
      return;
    }

    try {
      setIsWatering(true);

      // Get the watering value based on mode
      const wateringValue = wateringSettings.isTimeBased 
        ? parseInt(wateringSettings.duration) 
        : parseInt(wateringSettings.volume);

      // Start watering for all selected plants
      const wateringPromises = selectedPlants.map(async (plantId) => {
        const plant = plants.find(p => p.id === plantId);
        if (!plant) {
          console.error('Plant not found:', plantId);
          return;
        }

        try {
          // If time-based, use the duration directly
          // If volume-based, calculate duration based on flow rate (50ml/s)
          const duration = wateringSettings.isTimeBased 
            ? wateringValue 
            : Math.ceil(wateringValue / 50); // 50ml/s flow rate
          const volume = wateringSettings.isTimeBased 
            ? Math.round(wateringValue * 50) // 50ml/s flow rate
            : wateringValue;

          console.log(`Watering plant ${plant.name}:`, {
            duration,
            volume,
            isTimeBased: wateringSettings.isTimeBased
          });

          // Start watering
          await triggerManualWatering(plant.potId, duration, volume);

          // Set timer to automatically stop watering
          return new Promise((resolve) => {
            setTimeout(async () => {
              try {
                await stopWatering(plant.potId);
                console.log(`Stopped watering for plant ${plant.name}`);
              } catch (error) {
                console.error(`Error stopping watering for plant ${plant.name}:`, error);
              }
              resolve();
            }, duration * 1000);
          });
        } catch (error) {
          console.error('Error watering plant:', error);
          // Continue with other plants even if one fails
          return Promise.resolve();
        }
      });

      // Wait for all watering operations to complete
      await Promise.all(wateringPromises);

      Alert.alert('Success', 'Watering completed successfully');
      setShowPlantSelectionModal(false);
      setSelectedPlants([]);
    } catch (error) {
      console.error('Watering error:', error);
      Alert.alert('Error', 'Failed to start watering. Please try again.');
    } finally {
      setIsWatering(false);
    }
  };

  // Water Selected Plants function
  const startWaterAllPlants = async () => {
    if (selectedPlants.length === 0) {
      Alert.alert('Error', 'Please select at least one plant to water');
      return;
    }

    try {
      setIsWatering(true);

      // Get the watering value based on mode
      const wateringValue = wateringSettings.isTimeBased 
        ? parseInt(wateringSettings.duration) 
        : parseInt(wateringSettings.volume);

      // Start watering for selected plants only
      const wateringPromises = selectedPlants.map(async (plantId, index) => {
        const plant = plants.find(p => p.id === plantId);
        if (!plant) {
          console.error('Plant not found:', plantId);
          return;
        }

        if (!plant.potId) {
          console.error('Plant has no pot assigned:', plant.name);
          return;
        }

        try {
          // If time-based, use the duration directly
          // If volume-based, calculate duration based on flow rate (50ml/s)
          const duration = wateringSettings.isTimeBased 
            ? wateringValue 
            : Math.ceil(wateringValue / 50); // 50ml/s flow rate
          const volume = wateringSettings.isTimeBased 
            ? Math.round(wateringValue * 50) // 50ml/s flow rate
            : wateringValue;

          console.log(`Watering selected plants - plant ${plant.name} (${index + 1}/${selectedPlants.length}):`, {
            duration,
            volume,
            isTimeBased: wateringSettings.isTimeBased,
            plantId: plant.id,
            potId: plant.potId
          });

          // Start watering
          await triggerManualWatering(plant.potId, duration, volume);

          // Set timer to automatically stop watering
          return new Promise((resolve) => {
            setTimeout(async () => {
              try {
                await stopWatering(plant.potId);
                console.log(`Stopped watering for plant ${plant.name} (${index + 1}/${selectedPlants.length})`);
              } catch (error) {
                console.error(`Error stopping watering for plant ${plant.name}:`, error);
              }
              resolve();
            }, duration * 1000);
          });
        } catch (error) {
          console.error('Error watering plant:', error);
          // Continue with other plants even if one fails
          return Promise.resolve();
        }
      });

      // Wait for all watering operations to complete
      await Promise.all(wateringPromises);

      Alert.alert('Success', 'Selected plants watered successfully');
      setShowPlantSelectionModal(false);
      setSelectedPlants([]);
    } catch (error) {
      console.error('Watering selected plants error:', error);
      Alert.alert('Error', 'Failed to water selected plants. Please try again.');
    } finally {
      setIsWatering(false);
    }
  };

  // Water All Button
  const renderWaterAllButton = () => (
    <View style={styles.stickyButtonContainer}>
      <TouchableOpacity
        style={[styles.waterAllButton, isWatering && styles.waterAllButtonDisabled]}
        onPress={() => setShowSettingsModal(true)}
        disabled={isWatering}
      >
        <Text style={styles.waterAllButtonText}>
          {isWatering ? 'Watering in Progress...' : 'Water All Plants'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const handleProfilePress = () => {
    // Navigate to the Profile tab through Main
    navigation.navigate('Main', {
      screen: 'MainTabs',
      params: {
        screen: 'Profile'
      }
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={COLORS.primary} barStyle="light-content" />

      <LinearGradient
        colors={COLORS.gradientPrimary}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.greetingContainer}>
              <Text style={styles.greeting}>{getGreeting()}</Text>
              <Text style={styles.username}>{userProfile?.displayName || 'User'}</Text>
            </View>

            <TouchableOpacity
              style={styles.profileButton}
              onPress={handleProfilePress}
              activeOpacity={0.7}
            >
              <PlantImage
                key={`profile-${profileImageKey}`}
                plantId="user-profile"
                imageUrl={user?.photoURL}
                plantType="user"
                size="small"
                editable={false}
                style={styles.profileImageContainer}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.quickStats}>
            <View style={styles.statItem}>
              <Icon name="leaf" size={SIZES.iconMedium} color={COLORS.white} />
              <Text style={styles.statValue}>{plants.length}</Text>
              <Text style={styles.statLabel}>Plants</Text>
            </View>
            <View style={styles.statItem}>
              <Icon name="alert-circle" size={SIZES.iconMedium} color={COLORS.white} />
              <Text style={styles.statValue}>{getPlantsNeedingAttention()}</Text>
              <Text style={styles.statLabel}>Alerts</Text>
            </View>
            <View style={styles.statItem}>
              <Icon name="water-pump" size={SIZES.iconMedium} color={COLORS.white} />
              <Text style={styles.statValue}>{activePumpsCount}</Text>
              <Text style={styles.statLabel}>Active</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.contentContainer}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
        >
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Your Plants</Text>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => navigation.navigate('AddPlant')}
            >
              <Icon name="plus" size={SIZES.iconMedium} color={COLORS.primary} />
            </TouchableOpacity>
          </View>

          {plants.map(plant => (
            <PlantCard
              key={`${plant.id}-${plantImageKeys[plant.id]}`}
              plant={plant}
              sensorData={sensorData[plant.id] || {
                soilMoisture: 0,
                temperature: 0,
                humidity: 0
              }}
              onPress={() => handlePlantPress(plant)}
            />
          ))}

          {plants.length === 0 && (
            <View style={styles.emptyState}>
              <Icon name="leaf-off" size={SIZES.iconXXL} color={COLORS.gray400} />
              <Text style={styles.emptyStateTitle}>No Plants Yet</Text>
              <Text style={styles.emptyStateText}>
                Add your first plant to start monitoring
              </Text>
            </View>
          )}

          <View style={styles.bottomPadding} />
        </ScrollView>

        {renderWaterAllButton()}
      </View>

      <Modal
        visible={showSettingsModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSettingsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.settingsModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Watering Settings</Text>
              <TouchableOpacity onPress={() => setShowSettingsModal(false)}>
                <Icon name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <View style={styles.settingsContainer}>
              <View style={styles.settingRow}>
                <Text style={styles.settingLabel}>Watering Mode</Text>
                <View style={styles.modeToggle}>
                  <TouchableOpacity
                    style={[
                      styles.modeButton,
                      wateringSettings.isTimeBased && styles.modeButtonActive
                    ]}
                    onPress={() => setWateringSettings(prev => ({ ...prev, isTimeBased: true }))}
                  >
                    <Text style={[
                      styles.modeButtonText,
                      wateringSettings.isTimeBased && styles.modeButtonTextActive
                    ]}>Duration</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.modeButton,
                      !wateringSettings.isTimeBased && styles.modeButtonActive
                    ]}
                    onPress={() => setWateringSettings(prev => ({ ...prev, isTimeBased: false }))}
                  >
                    <Text style={[
                      styles.modeButtonText,
                      !wateringSettings.isTimeBased && styles.modeButtonTextActive
                    ]}>Volume</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.settingRow}>
                <Text style={styles.settingLabel}>
                  {wateringSettings.isTimeBased ? 'Duration (seconds)' : 'Volume (ml)'}
                </Text>
                <TextInput
                  style={styles.settingInput}
                  keyboardType="numeric"
                  value={wateringSettings.isTimeBased ? wateringSettings.duration : wateringSettings.volume}
                  onChangeText={(value) => {
                    const numValue = value.replace(/[^0-9]/g, '');
                    if (wateringSettings.isTimeBased) {
                      setWateringSettings(prev => ({
                        ...prev,
                        duration: numValue,
                        volume: calculateEquivalent(parseInt(numValue) || 0, true).toString()
                      }));
                    } else {
                      setWateringSettings(prev => ({
                        ...prev,
                        volume: numValue,
                        duration: calculateEquivalent(parseInt(numValue) || 0, false).toString()
                      }));
                    }
                  }}
                  placeholder={wateringSettings.isTimeBased ? "Enter duration" : "Enter volume"}
                />
              </View>

              <View style={styles.equivalentContainer}>
                <Text style={styles.equivalentLabel}>Equivalent {wateringSettings.isTimeBased ? 'Volume' : 'Duration'}:</Text>
                <Text style={styles.equivalentValue}>
                  {wateringSettings.isTimeBased 
                    ? `${wateringSettings.volume} ml`
                    : `${wateringSettings.duration} seconds`
                  }
                </Text>
              </View>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={() => {
                  setShowSettingsModal(false);
                  // Pre-select all plants for "Water All Plants" mode
                  setSelectedPlants(plants.map(plant => plant.id));
                  setShowPlantSelectionModal(true);
                }}
              >
                <Text style={styles.saveButtonText}>Select Plants to Water</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showPlantSelectionModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPlantSelectionModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.plantSelectionModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Plants to Water</Text>
              <TouchableOpacity onPress={() => setShowPlantSelectionModal(false)}>
                <Icon name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalContent}>
              <TouchableOpacity
                style={styles.selectAllButton}
                onPress={handleSelectAll}
              >
                <View style={[
                  styles.checkbox,
                  selectedPlants.length === plants.length && styles.checkboxSelected
                ]}>
                  {selectedPlants.length === plants.length && (
                    <Icon name="check" size={16} color="white" />
                  )}
                </View>
                <Text style={styles.selectAllText}>Select All Plants</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.plantListContainer}>
              {plants.map((plant) => (
                <View key={plant.id} style={styles.plantItem}>
                  <View style={styles.plantInfo}>
                    <Text style={styles.plantName}>{plant.name}</Text>
                    <Text style={styles.potId}>Pot {plant.potId}</Text>
                  </View>
                  <TouchableOpacity
                    style={[
                      styles.checkbox,
                      selectedPlants.includes(plant.id) && styles.checkboxSelected
                    ]}
                    onPress={() => {
                      if (selectedPlants.includes(plant.id)) {
                        setSelectedPlants(prev => prev.filter(id => id !== plant.id));
                      } else {
                        setSelectedPlants(prev => [...prev, plant.id]);
                      }
                    }}
                  >
                    {selectedPlants.includes(plant.id) && (
                      <Icon name="check" size={16} color="white" />
                    )}
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={[
                styles.startWateringButton,
                selectedPlants.length === 0 && styles.startWateringButtonDisabled
              ]}
              onPress={startWaterAllPlants}
              disabled={selectedPlants.length === 0 || isWatering}
            >
              <Text style={styles.startWateringButtonText}>
                {isWatering ? 'Watering in Progress...' : 'Water Selected Plants'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerGradient: {
    paddingBottom: SIZES.paddingLarge,
  },
  header: {
    paddingHorizontal: SIZES.paddingLarge,
    paddingTop: SIZES.paddingLarge,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SIZES.marginLarge,
  },
  greetingContainer: {
    flex: 1,
  },
  greeting: {
    fontSize: FONTS.h5,
    color: COLORS.white,
    opacity: 0.9,
    marginBottom: SIZES.marginXS,
  },
  username: {
    fontSize: FONTS.h2,
    fontWeight: '700',
    color: COLORS.white,
  },
  profileButton: {
    padding: SIZES.paddingXS,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  profileImageContainer: {
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 30,
    overflow: 'hidden',
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: SIZES.radiusLarge,
    paddingVertical: SIZES.paddingMedium,
    paddingHorizontal: SIZES.paddingSmall,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: FONTS.h3,
    fontWeight: '700',
    color: COLORS.white,
    marginTop: SIZES.marginXS,
  },
  statLabel: {
    fontSize: FONTS.body3,
    color: COLORS.white,
    opacity: 0.8,
    marginTop: 2,
  },
  scrollContent: {
    paddingHorizontal: SIZES.paddingLarge,
    paddingTop: SIZES.paddingMedium,
    paddingBottom: SIZES.paddingLarge,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.marginMedium,
  },
  sectionTitle: {
    fontSize: FONTS.h3,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primaryLightest,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.small,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SIZES.paddingXL * 2,
  },
  emptyStateTitle: {
    fontSize: FONTS.h3,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: SIZES.marginMedium,
    marginBottom: SIZES.marginSmall,
  },
  emptyStateText: {
    fontSize: FONTS.body2,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  modeContainer: {
    flexDirection: 'row',
    marginTop: SIZES.marginSmall,
    borderRadius: SIZES.radiusSmall,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  modeButton: {
    flex: 1,
    paddingVertical: SIZES.paddingSmall,
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  modeButtonActive: {
    backgroundColor: COLORS.primary,
  },
  modeButtonText: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
  },
  modeButtonTextActive: {
    color: COLORS.white,
  },
  wateringButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    padding: SIZES.paddingMedium,
    borderRadius: SIZES.radiusSmall,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SIZES.marginMedium,
  },
  wateringButtonDisabled: {
    backgroundColor: COLORS.gray,
    opacity: 0.7,
  },
  wateringButtonIcon: {
    marginRight: SIZES.marginSmall,
  },
  wateringButtonText: {
    ...FONTS.body2,
    color: COLORS.white,
    fontWeight: '600',
  },
  settingItem: {
    marginBottom: SIZES.marginMedium,
  },
  inputContainer: {
    marginBottom: SIZES.marginSmall,
  },
  settingText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    marginBottom: SIZES.marginXS,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    padding: SIZES.paddingSmall,
  },
  inputIcon: {
    marginLeft: SIZES.marginSmall,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingsModalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  settingsContainer: {
    gap: 20,
  },
  settingRow: {
    gap: 10,
  },
  settingLabel: {
    fontSize: 16,
    color: '#666',
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    padding: 4,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  modeButtonActive: {
    backgroundColor: '#4CAF50',
  },
  modeButtonText: {
    color: '#666',
    fontSize: 16,
  },
  modeButtonTextActive: {
    color: 'white',
    fontWeight: 'bold',
  },
  settingInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
  },
  equivalentContainer: {
    backgroundColor: '#f8f8f8',
    padding: 15,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  equivalentLabel: {
    fontSize: 16,
    color: '#666',
  },
  equivalentValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  plantSelectionModalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    width: '90%',
    height: '80%',
    display: 'flex',
    flexDirection: 'column',
  },
  selectAllContainer: {
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 15,
  },
  selectAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
  },
  selectAllText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 10,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#4CAF50',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
  },
  checkboxSelected: {
    backgroundColor: '#4CAF50',
  },
  plantListContainer: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 10,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },
  plantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    backgroundColor: 'white',
  },
  plantInfo: {
    flex: 1,
    marginRight: 10,
  },
  plantName: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  potId: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  startWateringButton: {
    backgroundColor: '#4CAF50',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
  },
  startWateringButtonDisabled: {
    backgroundColor: '#A5D6A7',
  },
  startWateringButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  contentContainer: {
    flex: 1,
    position: 'relative',
  },
  bottomPadding: {
    height: 100, // Space for sticky button
  },
  stickyButtonContainer: {
    position: 'absolute',
    bottom: 20, // Moved up from -70 to 20
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: 'transparent',
    zIndex: 1000, // Ensure it stays on top
  },
  waterAllButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  waterAllButtonDisabled: {
    backgroundColor: '#A5D6A7',
  },
  waterAllButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default HomeScreen;
