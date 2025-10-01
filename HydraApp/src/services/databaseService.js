import { ref, set, get, onValue, push, update, remove, query, orderByChild, orderByKey, startAt, endAt, limitToLast } from 'firebase/database';
import { collection, addDoc, getDoc, getDocs, updateDoc, deleteDoc, doc, setDoc, query as firestoreQuery, where, orderBy, limit as firestoreLimit, limitToLast as firestoreLimitToLast, onSnapshot } from 'firebase/firestore';
import { database, firestore } from './firebase';
import { getAuth, updateEmail, updatePassword, reauthenticateWithCredential, EmailAuthProvider, sendEmailVerification, applyActionCode } from 'firebase/auth';

// Realtime Database Services

/**
 * Get current sensor data for a specific plant
 * @param {string} plantId - The ID of the plant (pot1, pot2, pot3)
 * @param {function} callback - Callback function to handle data updates
 * @returns {function} - Unsubscribe function
 */
export const subscribePlantSensorData = (plantId, callback) => {
  const sensorRef = ref(database, `${plantId}`);

  const unsubscribe = onValue(sensorRef, (snapshot) => {
    const data = snapshot.val() || {
      soilMoisture: 0,
      temperature: 0,
      humidity: 0
    };
    callback(data);
  });

  return unsubscribe;
};

/**
 * Get pump status for a specific plant
 * @param {string} plantId - The ID of the plant (pot1, pot2, pot3)
 * @param {function} callback - Callback function to handle data updates
 * @returns {function} - Unsubscribe function
 */
export const subscribePumpStatus = (plantId, callback) => {
  const pumpRef = ref(database, `${plantId}/pump`);

  const unsubscribe = onValue(pumpRef, (snapshot) => {
    const pumpStatus = snapshot.val();
    // Convert boolean to status object
    const data = {
      status: pumpStatus ? 'on' : 'off',
      lastUpdated: new Date().toISOString()
    };
    callback(data);
  });

  return unsubscribe;
};

/**
 * Toggle pump status for a specific plant
 * @param {string} plantId - The ID of the plant (pot1, pot2, pot3)
 * @param {boolean} isOn - Whether to turn the pump on or off
 * @param {string} userId - The ID of the user
 * @returns {Promise} - Promise that resolves when the operation is complete
 */
export const togglePump = async (plantId, isOn, userId) => {
  try {
    console.log('Toggle pump called:', { plantId, isOn, userId });
    const pumpRef = ref(database, `${plantId}/pump`);
    const timestamp = new Date().toISOString();

    // First set the pump status
    await set(pumpRef, isOn);
    console.log('Pump status set to:', isOn);

    if (userId) {
      // Get plant details
      const plantDoc = await getDoc(doc(firestore, 'users', userId, 'plants', plantId));
      const plantData = plantDoc.exists() ? plantDoc.data() : null;
      console.log('Plant data retrieved:', plantData ? 'exists' : 'not found');

      if (isOn) {
        // Record start of watering
        const wateringStartRef = ref(database, `${plantId}/wateringStart`);
        await set(wateringStartRef, timestamp);
        console.log('Watering start time recorded:', timestamp);

        // Add to Firestore watering history
        const historyRef = collection(firestore, 'users', userId, 'wateringHistory');
        const newHistoryDoc = await addDoc(historyRef, {
          plantId,
          potId: plantId,
          method: 'manual',
          startTime: timestamp,
          status: 'in_progress',
          plantName: plantData?.name || 'Unknown Plant',
          soilMoisture: plantData?.currentMoisture || 0,
          temperature: plantData?.currentTemperature || 0,
          humidity: plantData?.currentHumidity || 0
        });
        console.log('New watering history record created:', newHistoryDoc.id);

        // Also add to realtime database for immediate feedback
        const realtimeHistoryRef = push(ref(database, `${plantId}/wateringHistory`));
        await set(realtimeHistoryRef, {
          method: 'manual',
          startTime: timestamp,
          status: 'in_progress'
        });
        console.log('Realtime history record created');
      } else {
        // Get the start time of the watering session
        const wateringStartSnapshot = await get(ref(database, `${plantId}/wateringStart`));
        const startTime = wateringStartSnapshot.val();
        console.log('Watering start time retrieved:', startTime);

        if (startTime) {
          // Calculate duration in seconds
          const duration = Math.round((new Date(timestamp).getTime() - new Date(startTime).getTime()) / 1000);
          console.log('Calculated watering duration:', duration, 'seconds');
          
          // Clear the start time
          await set(ref(database, `${plantId}/wateringStart`), null);
          console.log('Watering start time cleared');

          // Update the most recent watering history record
          const historyQuery = firestoreQuery(
            collection(firestore, 'users', userId, 'wateringHistory'),
            where('plantId', '==', plantId),
            where('status', '==', 'in_progress'),
            orderBy('startTime', 'desc'),
            firestoreLimit(1)
          );

          const historySnapshot = await getDocs(historyQuery);
          console.log('Found in-progress history records:', historySnapshot.size);

          if (!historySnapshot.empty) {
            const historyDoc = historySnapshot.docs[0];
            await updateDoc(historyDoc.ref, {
              endTime: timestamp,
              duration,
              status: 'completed',
              volume: Math.round(duration * 20) // Assuming 20ml per second flow rate
            });
            console.log('Updated watering history record:', historyDoc.id);
          }

          // Update realtime database record
          const realtimeHistoryQuery = query(
            ref(database, `${plantId}/wateringHistory`),
            orderByChild('startTime'),
            limitToLast(1)
          );

          const realtimeHistorySnapshot = await get(realtimeHistoryQuery);
          console.log('Found realtime history records:', realtimeHistorySnapshot.exists());

          if (realtimeHistorySnapshot.exists()) {
            const historyKey = Object.keys(realtimeHistorySnapshot.val())[0];
            await update(ref(database, `${plantId}/wateringHistory/${historyKey}`), {
              endTime: timestamp,
              duration,
              status: 'completed'
            });
            console.log('Updated realtime history record');
          }
        }
      }
    }

    return true;
  } catch (error) {
    console.error('Error in togglePump:', error);
    throw error;
  }
};

/**
 * Get watering history for a specific plant
 * @param {string} plantId - The ID of the plant (pot1, pot2, pot3)
 * @param {number} limit - Maximum number of records to retrieve
 * @param {function} callback - Callback function to handle data updates
 * @returns {function} - Unsubscribe function
 */
export const subscribeWateringHistory = (plantId, limitCount, callback) => {
  const historyRef = query(
    ref(database, `${plantId}/wateringHistory`),
    orderByChild('timestamp'),
    limitToLast(limitCount)
  );

  const unsubscribe = onValue(historyRef, (snapshot) => {
    const data = snapshot.val() || {};

    // Convert object to array and sort by timestamp
    const historyArray = Object.keys(data).map(key => ({
      id: key,
      ...data[key],
    })).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    callback(historyArray);
  });

  return unsubscribe;
};

/**
 * Add a watering record to history
 * @param {string} plantId - The ID of the plant (pot1, pot2, pot3)
 * @param {string} method - The watering method ('manual' or 'automatic')
 * @param {number} duration - The duration of watering in seconds
 * @returns {Promise} - Promise that resolves when the operation is complete
 */
export const addWateringRecord = async (plantId, method, duration) => {
  const historyRef = ref(database, `${plantId}/wateringHistory`);

  const newRecordRef = push(historyRef);
  return set(newRecordRef, {
    method,
    duration,
    timestamp: new Date().toISOString(),
  });
};

// Firestore Services

/**
 * Get user profile data
 * @param {string} userId - The ID of the user
 * @returns {Promise} - Promise that resolves with user data
 */
export const getUserProfile = async (userId) => {
  try {
    console.log('Getting user profile for:', userId);
    const userDoc = doc(firestore, 'users', userId);
    const userSnapshot = await getDoc(userDoc);

    if (userSnapshot.exists()) {
      console.log('User profile found');
      return userSnapshot.data();
    }

    // Create default profile if it doesn't exist
    console.log('Creating default user profile');
    const defaultProfile = {
      displayName: '',
      email: '',
      photoURL: null,
      settings: {
        alertNotificationsEnabled: true,
        wateringNotificationsEnabled: true,
        temperatureUnit: 'celsius',
        moistureUnit: 'percentage',
        language: 'en'
      },
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString()
    };

    await setDoc(userDoc, defaultProfile);
    console.log('Default profile created');
    return defaultProfile;
  } catch (error) {
    console.error('Error in getUserProfile:', error);
    throw error;
  }
};

/**
 * Create or update user profile
 * @param {string} userId - The ID of the user
 * @param {Object} userData - User profile data
 * @returns {Promise} - Promise that resolves when the operation is complete
 */
export const updateUserProfile = async (userId, userData) => {
  try {
    console.log('[FIRESTORE] updateUserProfile called with:', { userId, userData });
    
    if (!firestore) {
      console.error('[FIRESTORE] Firestore is not initialized');
      throw new Error('Firestore is not initialized');
    }
    
    if (!userId) {
      console.error('[FIRESTORE] No userId provided');
      throw new Error('No userId provided');
    }

    // Clean the userData object by removing undefined values
    const cleanUserData = Object.entries(userData).reduce((acc, [key, value]) => {
      if (value !== undefined) {
        acc[key] = value;
      }
      return acc;
    }, {});
    
    console.log('[FIRESTORE] Cleaned user data:', cleanUserData);

    const userDoc = doc(firestore, 'users', userId);
    console.log('[FIRESTORE] User document reference:', userDoc.path);
    
    const result = await setDoc(userDoc, cleanUserData, { merge: true });
    console.log('[FIRESTORE] User profile updated successfully');
    
    return result;
  } catch (error) {
    console.error('[FIRESTORE] Error updating user profile:', error);
    throw error;
  }
};

/**
 * Get plant settings for a user
 * @param {string} userId - The ID of the user
 * @param {string} plantId - The ID of the plant
 * @returns {Promise} - Promise that resolves with plant settings
 */
export const getPlantSettings = async (userId, plantId) => {
  try {
    if (!firestore) {
      console.error('getPlantSettings: Firestore is not initialized');
      return null;
    }

    if (!userId || !plantId) {
      console.warn('getPlantSettings: Missing userId or plantId', { userId, plantId });
      return null;
    }

    console.log('Getting plant settings for:', { userId, plantId });
    const settingsDoc = doc(firestore, 'users', userId, 'plantSettings', plantId);
    const settingsSnapshot = await getDoc(settingsDoc);

    if (settingsSnapshot.exists()) {
      const data = settingsSnapshot.data();
      console.log('Found plant settings:', data);
      return data;
    }

    console.log('No plant settings found');
    return null;
  } catch (error) {
    console.error('Error getting plant settings:', error);
    return null;
  }
};

/**
 * Update plant settings
 * @param {string} userId - The ID of the user
 * @param {string} plantId - The ID of the plant
 * @param {Object} settings - Plant settings data
 * @returns {Promise} - Promise that resolves when the operation is complete
 */
export const updatePlantSettings = async (userId, plantId, settings) => {
  const settingsDoc = doc(firestore, 'users', userId, 'plantSettings', plantId);
  return setDoc(settingsDoc, settings, { merge: true });
};

/**
 * Get all pots from the realtime database with availability status
 * @param {string} excludePlantId - Optional plant ID to exclude from occupancy check (for editing)
 * @returns {Promise<Array>} - Promise that resolves with all pots and their status
 */
export const getAvailablePots = async (excludePlantId = null) => {
  try {
    console.log('[POTS] Getting available pots, excludePlantId:', excludePlantId);
    const snapshot = await get(ref(database));
    const data = snapshot.val() || {};
    console.log('[POTS] Raw database data:', data);

    const pots = [];
    Object.keys(data).forEach(potId => {
      if (potId.startsWith('pot')) {
        const isOccupied = data[potId].occupied || false;
        const occupyingPlantId = data[potId].plantId || null;
        
        console.log(`[POTS] Pot ${potId}:`, {
          isOccupied,
          occupyingPlantId,
          excludePlantId
        });

        // Pot is available if:
        // 1. Not occupied, OR
        // 2. Occupied by the plant we're editing (excludePlantId)
        const available = !isOccupied || (excludePlantId && occupyingPlantId === excludePlantId);
        
        console.log(`[POTS] Pot ${potId} available:`, available);

        pots.push({
          id: potId,
          name: `Pot ${potId.replace('pot', '')}`,
          available,
          occupied: isOccupied,
          occupyingPlantId,
          sensorData: {
            soilMoisture: data[potId].soilMoisture || 0,
            temperature: data[potId].temperature || 0,
            humidity: data[potId].humidity || 0,
          }
        });
      }
    });

    console.log('[POTS] Final pots array:', pots);
    return pots;
  } catch (error) {
    console.error('Error getting available pots:', error);
    throw error;
  }
};

/**
 * Add a new plant to the user's collection
 * @param {string} userId - The ID of the user
 * @param {Object} plantData - Plant data including conditions and pot assignment
 * @returns {Promise} - Promise that resolves when the operation is complete
 */
export const addPlant = async (userId, plantData) => {
  try {
    // Generate a unique plant ID
    const plantId = `plant_${Date.now()}`;

    // Save plant data to Firestore
    const plantDoc = doc(firestore, 'users', userId, 'plants', plantId);
    await setDoc(plantDoc, {
      ...plantData,
      id: plantId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Mark the pot as occupied in the realtime database
    if (plantData.potId) {
      const potRef = ref(database, `${plantData.potId}/occupied`);
      await set(potRef, true);

      // Also store the plant ID in the pot data
      const plantIdRef = ref(database, `${plantData.potId}/plantId`);
      await set(plantIdRef, plantId);
    }

    return plantId;
  } catch (error) {
    console.error('Error adding plant:', error);
    throw error;
  }
};

/**
 * Get all plants for a user
 * @param {string} userId - The ID of the user
 * @returns {Promise<Array>} - Promise that resolves with user's plants
 */
export const getUserPlants = async (userId) => {
  try {
    console.log('Getting plants for user:', userId);
    const plantsRef = collection(firestore, 'users', userId, 'plants');
    const snapshot = await getDocs(plantsRef);
    
    if (snapshot.empty) {
      console.log('No plants found for user:', userId);
      return [];
    }

    const plants = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    console.log('Found plants:', plants.length);
    return plants;
  } catch (error) {
    console.error('Error getting user plants:', error);
    return [];
  }
};

/**
 * Update plant data
 * @param {string} userId - The ID of the user
 * @param {string} plantId - The ID of the plant
 * @param {Object} plantData - Updated plant data
 * @param {string} oldPotId - Previous pot ID (if pot is being changed)
 * @returns {Promise} - Promise that resolves when the operation is complete
 */
export const updatePlant = async (userId, plantId, plantData, oldPotId = null) => {
  try {
    // Create a clean copy of plantData without undefined values
    const cleanPlantData = Object.entries(plantData).reduce((acc, [key, value]) => {
      if (value !== undefined) {
        acc[key] = value;
      }
      return acc;
    }, {});

    // Update plant data in Firestore
    const plantDoc = doc(firestore, 'users', userId, 'plants', plantId);
    await setDoc(plantDoc, {
      ...cleanPlantData,
      updatedAt: new Date().toISOString(),
    }, { merge: true });

    // Handle pot changes if necessary
    if (oldPotId && oldPotId !== plantData.potId) {
      // Free up the old pot
      const oldPotRef = ref(database, `${oldPotId}/occupied`);
      await set(oldPotRef, false);

      const oldPlantIdRef = ref(database, `${oldPotId}/plantId`);
      await set(oldPlantIdRef, null);

      // Occupy the new pot
      if (plantData.potId) {
        const newPotRef = ref(database, `${plantData.potId}/occupied`);
        await set(newPotRef, true);

        const newPlantIdRef = ref(database, `${plantData.potId}/plantId`);
        await set(newPlantIdRef, plantId);
      }
    } else if (plantData.potId && !oldPotId) {
      // New pot assignment (plant didn't have a pot before)
      const potRef = ref(database, `${plantData.potId}/occupied`);
      await set(potRef, true);

      const plantIdRef = ref(database, `${plantData.potId}/plantId`);
      await set(plantIdRef, plantId);
    }

    return true;
  } catch (error) {
    console.error('Error updating plant:', error);
    throw error;
  }
};

/**
 * Delete a plant and free up its pot
 * @param {string} userId - The ID of the user
 * @param {string} plantId - The ID of the plant
 * @param {string} potId - The ID of the pot to free up
 * @returns {Promise} - Promise that resolves when the operation is complete
 */
export const deletePlant = async (userId, plantId, potId) => {
  try {
    // Delete plant from Firestore
    const plantDoc = doc(firestore, 'users', userId, 'plants', plantId);
    await deleteDoc(plantDoc);

    // Free up the pot in the realtime database
    if (potId) {
      const potRef = ref(database, `${potId}/occupied`);
      await set(potRef, false);

      const plantIdRef = ref(database, `${potId}/plantId`);
      await set(plantIdRef, null);
    }

    return true;
  } catch (error) {
    console.error('Error deleting plant:', error);
    throw error;
  }
};

/**
 * Check if plant needs watering based on conditions
 * @param {Object} sensorData - Current sensor readings
 * @param {Object} conditions - Plant's ideal conditions
 * @returns {boolean} - Whether the plant needs watering
 */
export const checkPlantNeedsWatering = (sensorData, conditions) => {
  if (!sensorData || !conditions) return false;

  const { soilMoisture, temperature, humidity } = sensorData;
  const { soilMoisture: soilRange, temperature: tempRange, humidity: humidityRange } = conditions;

  // Check if any condition is outside the ideal range
  const soilTooLow = soilMoisture < soilRange.min;
  const tempOutOfRange = temperature < tempRange.min || temperature > tempRange.max;
  const humidityTooLow = humidity < humidityRange.min;

  // Plant needs attention if soil is too dry or other conditions are poor
  return soilTooLow || tempOutOfRange || humidityTooLow;
};

/**
 * Trigger manual watering for a specific pot
 * @param {string} potId - The ID of the pot to water
 * @param {number} duration - The duration in seconds
 * @param {number} volume - The volume in ml
 * @returns {Promise} - Promise that resolves when the operation is complete
 */
export const triggerManualWatering = async (potId, duration, volume) => {
  try {
    // Get current user
    const auth = getAuth();
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('No user is currently logged in');
    }
    const userId = currentUser.uid;

    // Get pot data from realtime database
    const potRef = ref(database, potId);
    const potSnapshot = await get(potRef);
    if (!potSnapshot.exists()) {
      throw new Error(`No pot found with ID: ${potId}`);
    }
    const potData = potSnapshot.val();

    if (!potData.plantId) {
      throw new Error(`No plant assigned to pot ${potId}`);
    }

    // Get plant data from Firestore
    const plantRef = doc(firestore, `users/${userId}/plants/${potData.plantId}`);
    const plantDoc = await getDoc(plantRef);
    if (!plantDoc.exists()) {
      throw new Error(`No plant found with ID: ${potData.plantId}`);
    }
    const plantData = plantDoc.data();

    // Create watering history record
    const historyRef = collection(firestore, `users/${userId}/wateringHistory`);
    const historyData = {
      plantId: potData.plantId,
      potId: potId,
      method: 'manual',
      startTime: new Date().toISOString(),
      endTime: null,
      status: 'in_progress',
      duration: 0,
      volume: 0,
      targetVolume: volume,
      targetDuration: duration,
      soilMoistureBefore: potData.soilMoisture || 0,
      soilMoistureAfter: null,
      timestamp: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      userId: userId
    };
    const historyDoc = await addDoc(historyRef, historyData);

    // Update realtime database
    await update(potRef, {
      pump: true,
      manualWatering: true,
      lastWateringStart: new Date().toISOString(),
      wateringHistoryId: historyDoc.id,
      targetDuration: duration,
      targetVolume: volume
    });

    return true;
  } catch (error) {
    console.error('Error in triggerManualWatering:', error);
    throw error;
  }
};

/**
 * Stop watering for a specific pot
 * @param {string} potId - The ID of the pot to stop watering
 * @returns {Promise} - Promise that resolves when the operation is complete
 */
export const stopWatering = async (potId) => {
  try {
    console.log('Stopping watering for pot:', potId);
    
    // Get current user
    const auth = getAuth();
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('No user is currently logged in');
    }
    const userId = currentUser.uid;

    // Get pot data from realtime database
    const potRef = ref(database, potId);
    const potSnapshot = await get(potRef);
    if (!potSnapshot.exists()) {
      throw new Error(`No pot found with ID: ${potId}`);
    }
    const potData = potSnapshot.val();
    console.log('Pot data:', potData);

    // Update realtime database first to stop the pump
    await update(potRef, {
      pump: false,
      manualWatering: false,
      lastWateringTime: new Date().toISOString(),
      wateringHistoryId: null
    });

    // If there's no active watering session, just return
    if (!potData.wateringHistoryId) {
      console.log('No active watering session found, pump stopped');
      return true;
    }

    // Get the watering history record
    const historyRef = doc(firestore, `users/${userId}/wateringHistory/${potData.wateringHistoryId}`);
    const historyDoc = await getDoc(historyRef);
    if (!historyDoc.exists()) {
      console.log('Watering history record not found, but pump stopped');
      return true;
    }
    const historyData = historyDoc.data();
    console.log('Current history data:', historyData);

    // Calculate duration and volume
    const startTime = new Date(historyData.startTime);
    const endTime = new Date();
    const duration = Math.round((endTime - startTime) / 1000); // Duration in seconds
    
    // Calculate volume based on duration and flow rate (50ml/s)
    const volume = Math.round(duration * 50);

    // Update watering history record
    const updateData = {
      endTime: endTime.toISOString(),
      duration: duration,
      status: 'completed',
      volume: volume,
      soilMoistureAfter: potData.soilMoisture || 0
    };
    console.log('Updating history record with:', updateData);
    await updateDoc(historyRef, updateData);

    console.log('Watering stopped successfully');
    return true;
  } catch (error) {
    console.error('Error in stopWatering:', error);
    throw error;
  }
};

/**
 * Enable/disable automatic watering for a plant
 * @param {string} userId - The ID of the user
 * @param {string} plantId - The ID of the plant
 * @param {boolean} enabled - Whether to enable automatic watering
 * @param {number} targetMoisture - Target moisture level in percentage
 * @returns {Promise} - Promise that resolves when the operation is complete
 */
export const setAutomaticWatering = async (userId, plantId, enabled, targetMoisture) => {
  try {
    const plantDoc = doc(firestore, 'users', userId, 'plants', plantId);
    
    // If targetMoisture is undefined or null, use a default value of 60%
    const validTargetMoisture = targetMoisture ?? 60;
    
    await setDoc(plantDoc, {
      automaticWatering: enabled,
      targetMoisture: validTargetMoisture,
      updatedAt: new Date().toISOString(),
    }, { merge: true });

    return true;
  } catch (error) {
    console.error('Error setting automatic watering:', error);
    throw error;
  }
};

/**
 * Enable/disable interval-based automatic watering for a plant
 * @param {string} userId - The ID of the user
 * @param {string} plantId - The ID of the plant
 * @param {boolean} enabled - Whether to enable interval watering
 * @param {number} intervalHours - Watering interval in hours
 * @param {number} volume - Volume in ml for interval watering
 * @param {number} duration - Duration in seconds for interval watering
 * @returns {Promise} - Promise that resolves when the operation is complete
 */
export const setIntervalWatering = async (userId, plantId, enabled, intervalHours, volume, duration) => {
  try {
    const plantDoc = doc(firestore, 'users', userId, 'plants', plantId);
    
    // Ensure all values are valid numbers
    const validIntervalHours = intervalHours ?? 24; // Default to 24 hours
    const validVolume = volume ?? 100; // Default to 100ml
    const validDuration = duration ?? Math.ceil(validVolume / 20); // Calculate duration based on flow rate
    
    await setDoc(plantDoc, {
      intervalWatering: enabled,
      wateringInterval: validIntervalHours,
      intervalWateringVolume: validVolume,
      intervalWateringDuration: validDuration,
      lastIntervalWatering: enabled ? new Date().toISOString() : null,
      updatedAt: new Date().toISOString(),
    }, { merge: true });

    return true;
  } catch (error) {
    console.error('Error setting interval watering:', error);
    throw error;
  }
};

/**
 * Update watering interval for a plant
 * @param {string} userId - The ID of the user
 * @param {string} plantId - The ID of the plant
 * @param {number} intervalHours - New interval in hours
 * @returns {Promise} - Promise that resolves when the operation is complete
 */
export const updateWateringInterval = async (userId, plantId, intervalHours) => {
  try {
    const plantDoc = doc(firestore, 'users', userId, 'plants', plantId);
    await setDoc(plantDoc, {
      wateringInterval: intervalHours,
      updatedAt: new Date().toISOString(),
    }, { merge: true });

    return true;
  } catch (error) {
    console.error('Error updating watering interval:', error);
    throw error;
  }
};

/**
 * Check if plant needs interval watering
 * @param {Object} plant - Plant data with interval settings
 * @returns {boolean} - Whether the plant needs interval watering
 */
export const checkIntervalWateringDue = (plant) => {
  if (!plant.intervalWatering || !plant.wateringInterval || !plant.lastIntervalWatering) {
    return false;
  }

  const lastWatering = new Date(plant.lastIntervalWatering);
  const now = new Date();
  const intervalMs = plant.wateringInterval * 60 * 60 * 1000; // Convert hours to milliseconds

  return (now.getTime() - lastWatering.getTime()) >= intervalMs;
};

/**
 * Update last interval watering time
 * @param {string} userId - The ID of the user
 * @param {string} plantId - The ID of the plant
 * @returns {Promise} - Promise that resolves when the operation is complete
 */
export const updateLastIntervalWatering = async (userId, plantId) => {
  try {
    const plantDoc = doc(firestore, 'users', userId, 'plants', plantId);
    await setDoc(plantDoc, {
      lastIntervalWatering: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }, { merge: true });

    return true;
  } catch (error) {
    console.error('Error updating last interval watering:', error);
    throw error;
  }
};

/**
 * Update user's last activity timestamp
 * @param {string} userId - The ID of the user
 * @returns {Promise} - Promise that resolves when the operation is complete
 */
export const updateUserActivity = async (userId) => {
  try {
    if (!userId) {
      console.warn('No userId provided for activity update');
      return;
    }

    const userDoc = doc(firestore, 'users', userId);
    await setDoc(userDoc, {
      lastActivity: new Date().toISOString(),
    }, { merge: true });

    console.log('[ACTIVITY] User activity updated for:', userId);
  } catch (error) {
    console.error('Error updating user activity:', error);
    // Don't throw error to avoid disrupting user experience
  }
};

/**
 * Get count of active pumps (currently watering)
 * @returns {Promise<number>} - Promise that resolves with the number of active pumps
 */
export const getActivePumpsCount = async () => {
  try {
    const snapshot = await get(ref(database));
    const data = snapshot.val() || {};

    let activePumpsCount = 0;
    Object.keys(data).forEach(potId => {
      if (potId.startsWith('pot')) {
        const pumpStatus = data[potId].pump || false;
        if (pumpStatus) {
          activePumpsCount++;
        }
      }
    });

    return activePumpsCount;
  } catch (error) {
    console.error('Error getting active pumps count:', error);
    return 0;
  }
};

/**
 * Subscribe to active pumps count changes
 * @param {Function} callback - Callback function to handle count updates
 * @returns {Function} - Unsubscribe function
 */
export const subscribeToActivePumps = (callback) => {
  try {
    const dbRef = ref(database);

    const unsubscribe = onValue(dbRef, (snapshot) => {
      const data = snapshot.val() || {};

      let activePumpsCount = 0;
      Object.keys(data).forEach(potId => {
        if (potId.startsWith('pot')) {
          const pumpStatus = data[potId].pump || false;
          if (pumpStatus) {
            activePumpsCount++;
          }
        }
      });

      callback(activePumpsCount);
    });

    return unsubscribe;
  } catch (error) {
    console.error('Error subscribing to active pumps:', error);
    return () => {}; // Return empty function as fallback
  }
};

/**
 * Get watering status for a pot
 * @param {string} potId - The ID of the pot
 * @returns {Promise<Object>} - Promise that resolves with watering status
 */
export const getWateringStatus = async (potId) => {
  try {
    const snapshot = await get(ref(database, potId));
    const data = snapshot.val() || {};

    return {
      isWatering: data.pump || false,
      isManual: data.manualWatering || false,
      duration: data.wateringDuration || 0,
      lastWateringTime: data.lastWateringTime || null,
    };
  } catch (error) {
    console.error('Error getting watering status:', error);
    throw error;
  }
};

/**
 * Add a watering record to history
 * @param {string} userId - The ID of the user
 * @param {string} plantId - The ID of the plant
 * @param {string} potId - The ID of the pot
 * @param {Object} data - Watering data including method, volume, duration, and soil moisture
 * @returns {Promise} - Promise that resolves when the operation is complete
 */
export const addWateringHistory = async (userId, plantId, potId, data) => {
  try {
    console.log('Adding watering history:', {
      userId,
      plantId,
      potId,
      data
    });

    // Store in the user's watering history collection
    const historyRef = collection(firestore, 'users', userId, 'wateringHistory');
    const historyData = {
      userId,
      plantId,
      potId,
      ...data,
      createdAt: new Date().toISOString()
    };

    // If this is a new watering session, ensure it has a startTime
    if (!historyData.startTime) {
      historyData.startTime = new Date().toISOString();
    }

    // If this is a completed watering session, ensure it has an endTime
    if (historyData.status === 'completed' && !historyData.endTime) {
      historyData.endTime = new Date().toISOString();
    }

    const docRef = await addDoc(historyRef, historyData);
    console.log('Added watering history record:', {
      id: docRef.id,
      ...historyData
    });

    return docRef.id;
  } catch (error) {
    console.error('Error adding watering history:', error);
    throw error;
  }
};

/**
 * Store historical sensor data
 * @param {string} potId - The ID of the pot
 * @param {Object} sensorData - The sensor data to store
 * @returns {Promise} - Promise that resolves when data is stored
 */
export const storeHistoricalData = async (potId, sensorData) => {
  try {
    const timestamp = new Date().toISOString();
    // Convert timestamp to a safe format for Firebase path
    const safeTimestamp = timestamp.replace(/[.#$\[\]]/g, '_');
    const historyRef = ref(database, `history/${potId}/${safeTimestamp}`);

    await set(historyRef, {
      ...sensorData,
      timestamp,
    });

    // Keep only last 30 days of data to prevent database bloat
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const oldDataQuery = query(
      ref(database, `history/${potId}`),
      orderByKey(),
      endAt(thirtyDaysAgo.toISOString().replace(/[.#$\[\]]/g, '_'))
    );

    const oldDataSnapshot = await get(oldDataQuery);
    if (oldDataSnapshot.exists()) {
      const updates = {};
      oldDataSnapshot.forEach((child) => {
        updates[`history/${potId}/${child.key}`] = null;
      });
      await update(ref(database), updates);
    }

    return true;
  } catch (error) {
    console.error('Error storing historical data:', error);
    throw error;
  }
};

/**
 * Get historical sensor data for a pot
 * @param {string} potId - The ID of the pot
 * @param {string} timeRange - Time range ('day', 'week', 'month')
 * @returns {Promise<Array>} - Promise that resolves with historical data
 */
export const getHistoricalData = async (potId, timeRange = 'day') => {
  try {
    const now = new Date();
    let startTime;

    switch (timeRange) {
      case 'day':
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'week':
        startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }

    const historyQuery = query(
      ref(database, `history/${potId}`),
      orderByKey(),
      startAt(startTime.toISOString().replace(/[.#$\[\]]/g, '_')),
      endAt(now.toISOString().replace(/[.#$\[\]]/g, '_'))
    );

    const snapshot = await get(historyQuery);
    const data = [];

    if (snapshot.exists()) {
      snapshot.forEach((child) => {
        data.push({
          ...child.val(),
          key: child.key,
        });
      });
    }

    // If no historical data, return current data as single point
    if (data.length === 0) {
      const currentData = await get(ref(database, potId));
      if (currentData.exists()) {
        const current = currentData.val();
        data.push({
          soilMoisture: current.soilMoisture || 0,
          temperature: current.temperature || 0,
          humidity: current.humidity || 0,
          timestamp: now.toISOString(),
        });
      }
    }

    return data;
  } catch (error) {
    console.error('Error getting historical data:', error);
    return [];
  }
};

/**
 * Subscribe to sensor data and automatically store historical data
 * @param {string} potId - The ID of the pot
 * @param {Function} callback - Callback function to handle real-time data
 * @returns {Function} - Unsubscribe function
 */
export const subscribeAndStoreData = (potId, callback) => {
  try {
    let lastStoredTime = 0;
    const STORE_INTERVAL = 5 * 60 * 1000; // Store data every 5 minutes

    const unsubscribe = onValue(ref(database, potId), (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const now = Date.now();

        // Store historical data every 5 minutes
        if (now - lastStoredTime > STORE_INTERVAL) {
          storeHistoricalData(potId, {
            soilMoisture: data.soilMoisture || 0,
            temperature: data.temperature || 0,
            humidity: data.humidity || 0,
          }).catch(error => {
            console.error('Error auto-storing historical data:', error);
          });
          lastStoredTime = now;
        }

        // Call the callback with real-time data
        callback(data);
      }
    });

    return unsubscribe;
  } catch (error) {
    console.error('Error subscribing and storing data:', error);
    return () => {}; // Return empty function as fallback
  }
};

/**
 * Get watering history with filtering options
 * @param {string} userId - The ID of the user
 * @param {Object} filters - Filter options
 * @returns {Promise<Array>} - Promise that resolves with filtered watering history
 */
export const getWateringHistory = async (userId, filters = {}) => {
  try {
    const {
      plantId = null,
      potId = null,
      method = null, // 'manual', 'automatic', 'interval'
      dateRange = 'week', // 'day', 'week', 'month', 'all'
      limit = 50,
    } = filters;

    // Use simple query with only timestamp ordering to avoid index requirements
    const historyQuery = firestoreQuery(
      collection(firestore, 'users', userId, 'wateringHistory'),
      orderBy('timestamp', 'desc'),
      firestoreLimit(limit * 3) // Get more records for client-side filtering
    );

    const snapshot = await getDocs(historyQuery);
    let history = [];

    snapshot.forEach((doc) => {
      history.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    // Apply client-side filtering for all criteria
    // Filter by plant ID
    if (plantId) {
      history = history.filter(item => item.plantId === plantId);
    }

    // Filter by date range
    if (dateRange !== 'all') {
      const now = new Date();
      let startDate;

      switch (dateRange) {
        case 'day':
          startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
        default:
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      }

      history = history.filter(item =>
        new Date(item.timestamp) >= startDate
      );
    }

    // Filter by pot ID
    if (potId) {
      history = history.filter(item => item.potId === potId);
    }

    // Filter by method
    if (method) {
      history = history.filter(item => item.method === method);
    }

    // Apply final limit
    history = history.slice(0, limit);

    return history;
  } catch (error) {
    console.error('Error getting watering history:', error);
    return [];
  }
};

/**
 * Subscribe to watering history with real-time updates
 * @param {string} userId - The ID of the user
 * @param {Object} filters - Filter options
 * @param {Function} callback - Callback function to handle updates
 * @returns {Function} - Unsubscribe function
 */
export const subscribeToWateringHistory = (userId, filters, callback) => {
  try {
    const {
      plantId = null,
      potId = null,
      method = null,
      startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      endDate = new Date(),
      limit = 4,
      page = 1
    } = filters;

    // Ensure we have valid Date objects
    const startDateObj = startDate instanceof Date ? startDate : new Date(startDate);
    const endDateObj = endDate instanceof Date ? endDate : new Date(endDate);

    // Validate dates
    if (isNaN(startDateObj.getTime()) || isNaN(endDateObj.getTime())) {
      console.error('Invalid date objects:', { startDate, endDate });
      callback([], false);
      return () => {};
    }

    console.log('Subscribing to watering history with filters:', {
      userId,
      plantId,
      potId,
      method,
      startDate: startDateObj.toISOString(),
      endDate: endDateObj.toISOString(),
      limit,
      page
    });

    // Calculate the start index for pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    // Create the base query with a larger limit to handle client-side filtering
    let historyQuery = firestoreQuery(
      collection(firestore, `users/${userId}/wateringHistory`),
      orderBy('startTime', 'desc'),
      firestoreLimit(limit * 5)
    );

    console.log('Created history query for path:', `users/${userId}/wateringHistory`);

    const unsubscribe = onSnapshot(historyQuery, (snapshot) => {
      console.log('Received snapshot with', snapshot.size, 'documents');
      
      // Use a Map to ensure unique records by ID
      const historyMap = new Map();
      
      snapshot.forEach((doc) => {
        const data = doc.data();
        
        // Skip if we already have this record
        if (historyMap.has(doc.id)) {
          return;
        }
        
        // Calculate duration if not set
        let duration = data.duration;
        if (!duration && data.startTime && data.endTime) {
          duration = Math.round((new Date(data.endTime) - new Date(data.startTime)) / 1000);
        }

        // Calculate volume if not set
        let volume = data.volume;
        if (!volume && duration && data.targetVolume && data.targetDuration) {
          const targetDuration = typeof data.targetDuration === 'string' 
            ? parseFloat(data.targetDuration) 
            : data.targetDuration;
          volume = Math.round((duration / targetDuration) * data.targetVolume);
        }

        // Ensure all required fields are present
        const historyItem = {
          id: doc.id,
          plantId: data.plantId,
          potId: data.potId,
          method: data.method || 'manual',
          startTime: data.startTime || data.timestamp,
          endTime: data.endTime,
          status: data.status || 'completed',
          duration: duration || 0,
          volume: volume || 0,
          targetVolume: data.targetVolume || 250,
          targetDuration: typeof data.targetDuration === 'string' 
            ? parseFloat(data.targetDuration) 
            : (data.targetDuration || 30),
          soilMoistureBefore: data.soilMoistureBefore || 0,
          soilMoistureAfter: data.soilMoistureAfter || 0,
          timestamp: data.timestamp || data.startTime,
          createdAt: data.createdAt || data.startTime
        };

        historyMap.set(doc.id, historyItem);
      });

      // Convert Map to array and apply filters
      let history = Array.from(historyMap.values());
      
      // Filter by plant ID or pot ID (either one matching is sufficient)
      if (plantId || potId) {
        history = history.filter(item => 
          (plantId && item.plantId === plantId) || 
          (potId && item.potId === potId)
        );
      }

      if (method) {
        history = history.filter(item => item.method === method);
      }

      // Filter by date range
      history = history.filter(item => {
        const itemDate = new Date(item.startTime);
        return itemDate >= startDateObj && itemDate <= endDateObj;
      });

      // Sort by startTime in descending order
      history.sort((a, b) => new Date(b.startTime) - new Date(a.startTime));

      // Apply pagination
      const paginatedHistory = history.slice(startIndex, endIndex);
      
      // Determine if there are more records available
      const hasMore = history.length > endIndex;

      callback(paginatedHistory, hasMore);
    }, (error) => {
      console.error('Error in watering history subscription:', error);
      callback([], false);
    });

    return unsubscribe;
  } catch (error) {
    console.error('Error subscribing to watering history:', error);
    return () => {}; // Return empty function as fallback
  }
};

export const deleteWateringHistory = async (userId, historyId) => {
  try {
    const historyRef = doc(firestore, 'users', userId, 'wateringHistory', historyId);
    await deleteDoc(historyRef);
    return true;
  } catch (error) {
    console.error('Error deleting watering history:', error);
    throw error;
  }
};

export const deleteAllWateringHistory = async (userId) => {
  try {
    const historyRef = collection(firestore, 'users', userId, 'wateringHistory');
    const historySnapshot = await getDocs(historyRef);
    
    const deletePromises = historySnapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);
    
    return true;
  } catch (error) {
    console.error('Error deleting all watering history:', error);
    throw error;
  }
};

// Rate limiting for email operations
let lastVerificationAttempt = 0;
let lastUpdateAttempt = 0;
const VERIFICATION_COOLDOWN = 30000; // 30 seconds cooldown for verification
const UPDATE_COOLDOWN = 5000; // 5 seconds cooldown for updates

/**
 * Send verification email
 * @param {Object} user - Firebase user object
 */
export const sendVerificationEmail = async (user) => {
  try {
    const auth = getAuth();
    if (!auth.currentUser) {
      throw new Error('No authenticated user found');
    }
    await sendEmailVerification(auth.currentUser);
  } catch (error) {
    console.error('Error sending verification email:', error);
    throw error;
  }
};

/**
 * Update user's email
 * @param {Object} user - Firebase user object
 * @param {string} newEmail - New email address
 */
export const updateUserEmail = async (user, newEmail) => {
  try {
    const auth = getAuth();
    if (!auth.currentUser) {
      throw new Error('No authenticated user found');
    }

    // Check if current email is verified
    if (!auth.currentUser.emailVerified) {
      throw new Error('auth/email-not-verified');
    }

    // Check rate limiting for updates
    const now = Date.now();
    if (now - lastUpdateAttempt < UPDATE_COOLDOWN) {
      const waitTime = Math.ceil((UPDATE_COOLDOWN - (now - lastUpdateAttempt)) / 1000);
      throw new Error(`Please wait ${waitTime} seconds before trying to update your email.`);
    }

    // Update last attempt time
    lastUpdateAttempt = now;

    // Update the email
    await updateEmail(auth.currentUser, newEmail);

    // Update user profile in Firestore
    await updateUserProfile(user.uid, {
      email: newEmail,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error updating email:', error);
    if (error.code === 'auth/too-many-requests') {
      throw new Error('Too many attempts. Please wait a few minutes before trying again.');
    }
    throw error;
  }
};

/**
 * Update user's password
 * @param {Object} user - Firebase user object
 * @param {string} currentPassword - Current password
 * @param {string} newPassword - New password
 */
export const updateUserPassword = async (user, currentPassword, newPassword) => {
  try {
    const auth = getAuth();
    if (!auth.currentUser) {
      throw new Error('No authenticated user found');
    }

    // Re-authenticate user before changing password
    const credential = EmailAuthProvider.credential(auth.currentUser.email, currentPassword);
    await reauthenticateWithCredential(auth.currentUser, credential);
    
    // Update password
    await updatePassword(auth.currentUser, newPassword);
  } catch (error) {
    console.error('Error updating password:', error);
    throw error;
  }
};

/**
 * Initialize pot data in the Realtime Database
 * This creates the basic pot structure with default values
 * @returns {Promise} - Promise that resolves when initialization is complete
 */
export const initializePots = async () => {
  try {
    console.log('[DATABASE] Initializing pots in Realtime Database...');
    
    const pots = {};
    
    // Create 6 pots with default values
    for (let i = 1; i <= 6; i++) {
      const potId = `pot${i}`;
      pots[potId] = {
        occupied: false,
        plantId: null,
        soilMoisture: 0,
        temperature: 0,
        humidity: 0,
        lastUpdated: new Date().toISOString()
      };
    }
    
    // Set all pots at once
    await set(ref(database), pots);
    
    console.log('[DATABASE] Pots initialized successfully');
    return true;
  } catch (error) {
    console.error('[DATABASE] Error initializing pots:', error);
    throw error;
  }
};

/**
 * Synchronize existing plants with Realtime Database
 * This fixes the issue where plants exist in Firestore but pots aren't marked as occupied
 * @param {string} userId - The ID of the user
 * @returns {Promise} - Promise that resolves when synchronization is complete
 */
export const synchronizePlantsWithPots = async (userId) => {
  try {
    console.log('[SYNC] Starting plant-pot synchronization for user:', userId);
    
    // Get all user's plants from Firestore
    const plants = await getUserPlants(userId);
    console.log('[SYNC] Found plants:', plants.length);
    
    // Update Realtime Database for each plant
    for (const plant of plants) {
      if (plant.potId) {
        console.log(`[SYNC] Marking pot ${plant.potId} as occupied by plant ${plant.id}`);
        
        // Mark pot as occupied
        const potRef = ref(database, `${plant.potId}/occupied`);
        await set(potRef, true);
        
        // Store plant ID in pot data
        const plantIdRef = ref(database, `${plant.potId}/plantId`);
        await set(plantIdRef, plant.id);
        
        console.log(`[SYNC] Pot ${plant.potId} synchronized successfully`);
      }
    }
    
    console.log('[SYNC] Plant-pot synchronization completed');
    return true;
  } catch (error) {
    console.error('[SYNC] Error synchronizing plants with pots:', error);
    throw error;
  }
};
