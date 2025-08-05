import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Switch,
  TextInput,
  Modal,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS, SHADOWS } from '../constants/theme';
import { doc, setDoc, updateDoc } from 'firebase/firestore';
import { firestore } from '../services/firebase';
import {
  triggerManualWatering,
  stopWatering,
  setAutomaticWatering,
  setIntervalWatering,
  updateWateringInterval,
  checkIntervalWateringDue,
  getWateringStatus,
  addWateringHistory
} from '../services/databaseService';
import { useAuth } from '../context/AuthContext';

const WateringControls = ({ plant, sensorData, onWateringChange }) => {
  const { user } = useAuth();
  const [isWatering, setIsWatering] = useState(false);
  const [isManualWatering, setIsManualWatering] = useState(false);
  const [automaticEnabled, setAutomaticEnabled] = useState(plant.automaticWatering || false);
  const [intervalEnabled, setIntervalEnabled] = useState(plant.intervalWatering || false);
  const [wateringInterval, setWateringInterval] = useState(plant.wateringInterval || 24);
  const [showIntervalEdit, setShowIntervalEdit] = useState(false);
  const [customInterval, setCustomInterval] = useState(wateringInterval.toString());
  const [loading, setLoading] = useState(false);
  const [wateringTimer, setWateringTimer] = useState(null);
  
  // State variables for watering settings
  const [manualVolume, setManualVolume] = useState(plant.wateringVolume || 100);
  const [targetMoisture, setTargetMoisture] = useState(plant.targetMoisture || 50);
  const [intervalVolume, setIntervalVolume] = useState(plant.intervalWateringVolume || 100);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [currentSettingMode, setCurrentSettingMode] = useState(null);

  // Add new state for condition-based watering
  const [isConditionBasedActive, setIsConditionBasedActive] = useState(false);

  // Add new state for input type
  const [inputType, setInputType] = useState('volume'); // 'volume' or 'duration'
  const [manualDuration, setManualDuration] = useState('0');
  const [intervalDuration, setIntervalDuration] = useState('0');

  // Add new state for manual watering modal
  const [showManualWateringModal, setShowManualWateringModal] = useState(false);
  const [tempVolume, setTempVolume] = useState(manualVolume);
  const [tempDuration, setTempDuration] = useState((manualVolume / 50).toFixed(2));

  // Calculate volume based on duration (50ml/s flow rate)
  const calculateVolume = (duration) => {
    return (duration * 50).toFixed(0);
  };

  // Calculate duration based on volume (50ml/s flow rate)
  const calculateDuration = (volume) => {
    return (parseFloat(volume) / 50).toFixed(2);
  };

  // Handle volume change with decimal support
  const handleVolumeChange = (text) => {
    // Allow empty string for better UX
    if (text === '') {
      setTempVolume('');
      setTempDuration('');
      return;
    }

    // Only allow numbers and one decimal point
    if (!/^\d*\.?\d*$/.test(text)) {
      return;
    }

    const volume = parseFloat(text) || 0;
    setTempVolume(text); // Keep the raw input for display
    setTempDuration(convertVolumeToDuration(volume));
  };

  // Handle duration change with decimal support
  const handleDurationChange = (text) => {
    // Allow empty string for better UX
    if (text === '') {
      setTempDuration('');
      setTempVolume('');
      return;
    }

    // Only allow numbers and one decimal point
    if (!/^\d*\.?\d*$/.test(text)) {
      return;
    }

    const duration = parseFloat(text) || 0;
    setTempDuration(text); // Keep the raw input for display
    setTempVolume(convertDurationToVolume(duration).toString());
  };

  // Check watering status on mount and when potId changes
  useEffect(() => {
    if (plant.potId) {
      const checkStatus = async () => {
        try {
          const status = await getWateringStatus(plant.potId);
          setIsWatering(status.isWatering);
          setIsManualWatering(status.isManual);
        } catch (error) {
          console.error('Error checking watering status:', error);
        }
      };
      checkStatus();
    }
  }, [plant.potId]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (wateringTimer) {
        clearTimeout(wateringTimer);
      }
    };
  }, [wateringTimer]);

  // Add effect to monitor soil moisture and trigger condition-based watering
  useEffect(() => {
    const handleConditionBasedWatering = async () => {
      if (!automaticEnabled || !sensorData || !plant.conditions) return;

      const currentMoisture = sensorData.soilMoisture || 0;
      const minMoisture = plant.conditions.soilMoisture?.min || 30; // Fallback to 30% if not set
      
      // Start watering if moisture is below minimum threshold
      if (currentMoisture < minMoisture && !isWatering) {
        try {
          setLoading(true);
          await triggerManualWatering(plant.potId, 0, 0); // Duration and volume don't matter for condition-based
          setIsWatering(true);
          setIsConditionBasedActive(true);
          
          // Add to history
          await addWateringHistory(user.uid, plant.id, plant.potId, {
            method: 'automatic',
            startTime: new Date().toISOString(),
            endTime: null,
            status: 'in_progress',
            volume: 'continuous',
            duration: 'until_target',
            soilMoistureBefore: currentMoisture,
            targetMoisture: targetMoisture,
            minMoisture: minMoisture
          });

          if (onWateringChange) onWateringChange();
        } catch (error) {
          console.error('Error starting condition-based watering:', error);
        } finally {
          setLoading(false);
        }
      }
      
      // Stop watering if target moisture is reached
      if (isConditionBasedActive && currentMoisture >= targetMoisture) {
        try {
          setLoading(true);
          await stopWatering(plant.potId);
          setIsWatering(false);
          setIsConditionBasedActive(false);

          // Add to history
          await addWateringHistory(user.uid, plant.id, plant.potId, {
            method: 'automatic',
            startTime: new Date(Date.now() - 1000).toISOString(), // Approximate start time
            endTime: new Date().toISOString(),
            status: 'completed',
            volume: 'continuous',
            duration: 'completed',
            soilMoistureBefore: currentMoisture,
            soilMoistureAfter: currentMoisture,
            targetMoisture: targetMoisture,
            minMoisture: minMoisture
          });

          if (onWateringChange) onWateringChange();
        } catch (error) {
          console.error('Error stopping condition-based watering:', error);
        } finally {
          setLoading(false);
        }
      }
    };

    handleConditionBasedWatering();
  }, [sensorData?.soilMoisture, automaticEnabled, targetMoisture, plant.conditions]);

  // Check if condition-based watering is active
  const isConditionBasedWateringActive = automaticEnabled && needsWatering && !isManualWatering;

  // Check if interval watering is active
  const isIntervalWateringActive = intervalEnabled && intervalDue && !isManualWatering;

  // Check if manual watering button should be disabled
  const isManualButtonDisabled = loading || isConditionBasedActive || isIntervalWateringActive;

  const handleManualWatering = async () => {
    if (!user) {
      Alert.alert('Error', 'You must be logged in to water plants');
      return;
    }
    setTempVolume(manualVolume.toString());
    setTempDuration(convertVolumeToDuration(manualVolume));
    setShowManualWateringModal(true);
  };

  const handleStartWatering = async () => {
    setLoading(true);
    try {
      // Convert string inputs to numbers for the API call
      const volume = parseFloat(tempVolume) || 0;
      const duration = parseFloat(tempDuration) || 0;

      // Start watering
      await startWatering(volume);

      // Add watering history
      await addWateringHistory(user.uid, plant.id, plant.potId, {
        timestamp: new Date().toISOString(),
        volume: volume,
        duration: duration,
        mode: 'manual',
      });

      // Update the manual volume state
      setManualVolume(volume);

      // Call the watering completion callback with the volume
      if (onWateringChange) {
        onWateringChange(volume);
      }

      // Close the modal
      setShowManualWateringModal(false);
    } catch (error) {
      console.error('Error watering plant:', error);
      Alert.alert('Error', 'Failed to water plant. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const startWatering = async (volume) => {
    try {
      setLoading(true);
      const duration = parseFloat(calculateDuration(volume));
      
      // Start watering
      await triggerManualWatering(plant.potId, duration, volume);
      setIsWatering(true);
      setIsManualWatering(true);

      // Set timer to automatically stop watering
      const timer = setTimeout(async () => {
        try {
          await stopWatering(plant.potId);
          setIsWatering(false);
          setIsManualWatering(false);

          if (onWateringChange) onWateringChange();

          // Show success message with volume
          Alert.alert('Success', `Watering completed: ${volume}ml`);
        } catch (error) {
          console.error('Error auto-stopping watering:', error);
        }
        setWateringTimer(null);
      }, duration * 1000);

      setWateringTimer(timer);

      if (onWateringChange) onWateringChange();
    } catch (error) {
      console.error('Error starting watering:', error);
      Alert.alert('Error', 'Failed to start watering');
    } finally {
      setLoading(false);
    }
  };

  const handleAutomaticToggle = async (enabled) => {
    if (enabled) {
      // Show settings modal for automatic watering
      setCurrentSettingMode('automatic');
      setShowSettingsModal(true);
    } else {
      try {
        setLoading(true);
        await setAutomaticWatering(user.uid, plant.id, false);
        setAutomaticEnabled(false);

        Alert.alert(
          'Success',
          `Condition-based watering disabled for ${plant.name}`
        );
      } catch (error) {
        console.error('Error toggling automatic watering:', error);
        Alert.alert('Error', 'Failed to update automatic watering setting');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleIntervalToggle = async (enabled) => {
    if (enabled) {
      // Show settings modal for interval watering
      setCurrentSettingMode('interval');
      setShowSettingsModal(true);
    } else {
      try {
        setLoading(true);
        await setIntervalWatering(user.uid, plant.id, false);
        setIntervalEnabled(false);

        Alert.alert(
          'Success',
          `Interval watering disabled for ${plant.name}`
        );
      } catch (error) {
        console.error('Error toggling interval watering:', error);
        Alert.alert('Error', 'Failed to update interval watering setting');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleChangeInterval = () => {
    setCurrentSettingMode('interval');
    setShowSettingsModal(true);
  };

  const handleCustomIntervalSave = () => {
    const hours = parseInt(customInterval);
    if (hours && hours >= 1 && hours <= 168) {
      updateInterval(hours);
      setShowIntervalEdit(false);
    } else {
      Alert.alert('Error', 'Please enter a valid number between 1 and 168 hours');
    }
  };

  const handleCustomIntervalCancel = () => {
    setCustomInterval(wateringInterval.toString());
    setShowIntervalEdit(false);
  };

  const updateInterval = async (hours) => {
    try {
      setLoading(true);
      await updateWateringInterval(user.uid, plant.id, hours);
      setWateringInterval(hours);

      Alert.alert('Success', `Watering interval updated to ${hours} hours`);
    } catch (error) {
      console.error('Error updating watering interval:', error);
      Alert.alert('Error', 'Failed to update watering interval');
    } finally {
      setLoading(false);
    }
  };

  const handleIntervalWatering = async () => {
    if (!user) {
      Alert.alert('Error', 'You must be logged in to set interval watering');
      return;
    }

    setLoading(true);
    try {
      // Add watering history
      await addWateringHistory(user.uid, plant.id, plant.potId, {
        timestamp: new Date().toISOString(),
        volume: intervalVolume,
        mode: 'interval',
        interval: wateringInterval,
      });

      // Update plant watering settings
      await setIntervalWatering(user.uid, plant.id, true, wateringInterval, intervalVolume, calculateDuration(intervalVolume));

      // Call the watering completion callback
      if (onWateringChange) {
        onWateringChange();
      }
    } catch (error) {
      console.error('Error setting interval watering:', error);
      Alert.alert('Error', 'Failed to set interval watering. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleStopWatering = async () => {
    if (!user) {
      Alert.alert('Error', 'You must be logged in to stop watering');
      return;
    }

    setLoading(true);
    try {
      // Stop watering
      await stopWatering(plant.potId);

      // Add watering history
      await addWateringHistory(user.uid, plant.id, plant.potId, {
        timestamp: new Date().toISOString(),
        volume: 0,
        mode: 'manual',
        status: 'stopped'
      });

      // Call the watering completion callback
      if (onWateringChange) {
        onWateringChange();
      }

      Alert.alert('Success', 'Watering stopped successfully');
    } catch (error) {
      console.error('Error stopping watering:', error);
      Alert.alert('Error', 'Failed to stop watering. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveWateringSettings = async () => {
    try {
      setLoading(true);
      if (currentSettingMode === 'automatic') {
        // Update plant document with automatic watering settings
        const plantDoc = doc(firestore, 'users', user.uid, 'plants', plant.id);
        await updateDoc(plantDoc, {
          wateringMode: 'automatic',
          targetMoisture: targetMoisture,
          automaticWatering: true
        });
        // Toggle the switch on after saving
        setAutomaticEnabled(true);
      } else {
        // Update plant document with interval watering settings
        const plantDoc = doc(firestore, 'users', user.uid, 'plants', plant.id);
        await updateDoc(plantDoc, {
          wateringMode: 'interval',
          wateringInterval: wateringInterval,
          wateringVolume: intervalVolume,
          intervalWatering: true
        });
        // Toggle the switch on after saving
        setIntervalEnabled(true);
      }
      setShowSettingsModal(false);
      if (onWateringChange) onWateringChange();
    } catch (error) {
      console.error('Error saving watering settings:', error);
      Alert.alert('Error', 'Failed to save watering settings');
    } finally {
      setLoading(false);
    }
  };

  // Update the modal close handler to ensure switch stays off when cancelled
  const handleModalClose = () => {
    setShowSettingsModal(false);
    // Reset the switch state to off when modal is closed without saving
    if (currentSettingMode === 'automatic') {
      setAutomaticEnabled(false);
    } else {
      setIntervalEnabled(false);
    }
  };

  const needsWatering = plant.conditions && sensorData ?
    sensorData.soilMoisture < (plant.conditions.soilMoisture?.min || 30) : false;

  const intervalDue = checkIntervalWateringDue(plant);

  const getNextWateringTime = () => {
    if (!plant.lastIntervalWatering || !plant.wateringInterval) return 'Not set';

    const lastWatering = new Date(plant.lastIntervalWatering);
    const nextWatering = new Date(lastWatering.getTime() + (plant.wateringInterval * 60 * 60 * 1000));
    const now = new Date();

    if (nextWatering <= now) return 'Due now';

    const diffMs = nextWatering.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    if (diffHours > 0) {
      return `In ${diffHours}h ${diffMinutes}m`;
    } else {
      return `In ${diffMinutes}m`;
    }
  };

  // Convert between volume and duration with decimal support
  const convertVolumeToDuration = (volume) => {
    const duration = parseFloat(volume) / 50;
    return duration.toFixed(2);
  };

  const convertDurationToVolume = (duration) => {
    const volume = parseFloat(duration) * 50;
    return Math.round(volume);
  };

  const handleChangeTargetMoisture = () => {
    setCurrentSettingMode('automatic');
    setShowSettingsModal(true);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Watering Controls</Text>
      <Text style={styles.subtitle}>
        Pump flow rate: 50ml/s
      </Text>

      {/* Manual Watering */}
      <View style={styles.controlSection}>
        <View style={styles.controlHeader}>
          <Icon name="hand-water" size={SIZES.iconMedium} color={COLORS.primary} />
          <Text style={styles.controlTitle}>Manual Watering</Text>
        </View>

        <TouchableOpacity
          style={[
            styles.waterButton,
            isWatering && styles.waterButtonActive,
            isManualButtonDisabled && styles.waterButtonDisabled
          ]}
          onPress={handleManualWatering}
          disabled={isManualButtonDisabled}
        >
          <Icon
            name={isWatering ? "stop" : "water"}
            size={SIZES.iconMedium}
            color={COLORS.white}
          />
          <Text style={styles.waterButtonText}>
            {isWatering ? 'Stop Watering' : 'Water Now'}
          </Text>
        </TouchableOpacity>

        {isWatering && isManualWatering && (
          <Text style={styles.statusText}>
            💧 Currently watering...
          </Text>
        )}

        {isConditionBasedActive && (
          <Text style={[styles.statusText, { color: COLORS.secondary }]}>
            Condition-based watering active.     Current: {sensorData?.soilMoisture || 0}%, Target: {targetMoisture}%
          </Text>
        )}

        {isIntervalWateringActive && (
          <Text style={[styles.statusText, { color: COLORS.accent }]}>
            💧 Interval watering active. Volume: {intervalVolume}ml
          </Text>
        )}
      </View>

      {/* Condition-Based Automatic Watering */}
      <View style={styles.controlSection}>
        <View style={styles.controlHeader}>
          <Icon name="robot" size={SIZES.iconMedium} color={COLORS.secondary} />
          <Text style={styles.controlTitle}>Condition-Based Watering</Text>
        </View>
        <View style={styles.automaticControl}>
          <View style={styles.automaticInfo}>
            <Text style={styles.automaticDescription}>
              Water automatically when soil moisture drops below {plant.conditions?.soilMoisture?.min || 30}% and continue until it reaches {targetMoisture}%
            </Text>
            <TouchableOpacity
              style={[styles.sectionEditButton,]}
              onPress={handleChangeTargetMoisture}
              disabled={loading}
            >
              <Icon name="pencil" size={14} color={COLORS.secondary} />
              <Text style={[styles.sectionEditButtonText, { color: COLORS.secondary }]}>Change Target Moisture</Text>
            </TouchableOpacity>
          </View>
          <Switch
            value={automaticEnabled}
            onValueChange={handleAutomaticToggle}
            trackColor={{ false: COLORS.gray300, true: COLORS.secondaryLight }}
            thumbColor={automaticEnabled ? COLORS.secondary : COLORS.gray500}
            disabled={loading}
          />
        </View>
      </View>

      {/* Interval-Based Automatic Watering */}
      <View style={styles.controlSection}>
        <View style={styles.controlHeader}>
          <Icon name="clock-outline" size={SIZES.iconMedium} color={COLORS.accent} />
          <Text style={styles.controlTitle}>Interval Watering</Text>
        </View>

        <View style={styles.automaticControl}>
          <View style={styles.automaticInfo}>
            <Text style={styles.automaticDescription}>
              Waters {intervalVolume}ml automatically every {wateringInterval} hours
            </Text>
            <TouchableOpacity
              style={styles.intervalEditButton}
              onPress={handleChangeInterval}
              disabled={loading}
            >
              <Icon name="pencil" size={SIZES.iconSmall} color={COLORS.accent} />
              <Text style={styles.intervalEditText}>Change interval</Text>
            </TouchableOpacity>
            {intervalDue && intervalEnabled && (
              <Text style={styles.needsWateringText}>
                ⏰ Interval watering is due!
              </Text>
            )}
          </View>

          <Switch
            value={intervalEnabled}
            onValueChange={handleIntervalToggle}
            trackColor={{ false: COLORS.gray300, true: COLORS.accentLight }}
            thumbColor={intervalEnabled ? COLORS.accent : COLORS.gray500}
            disabled={loading}
          />
        </View>
      </View>

      {/* Status Info */}
      <View style={styles.statusSection}>
        <Text style={styles.statusTitle}>Current Status</Text>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Soil Moisture:</Text>
          <Text style={[
            styles.statusValue,
            { color: needsWatering ? COLORS.danger : COLORS.success }
          ]}>
            {sensorData?.soilMoisture || 0}%
          </Text>
        </View>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Target Range:</Text>
          <Text style={styles.statusValue}>
            {plant.conditions?.soilMoisture?.min || 0}% - {plant.conditions?.soilMoisture?.max || 100}%
          </Text>
        </View>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Condition-Based:</Text>
          <Text style={[
            styles.statusValue,
            { color: automaticEnabled ? COLORS.success : COLORS.gray500 }
          ]}>
            {automaticEnabled ? 'Enabled' : 'Disabled'}
          </Text>
        </View>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Interval Watering:</Text>
          <Text style={[
            styles.statusValue,
            { color: intervalEnabled ? COLORS.success : COLORS.gray500 }
          ]}>
            {intervalEnabled ? `${intervalVolume}ml every ${wateringInterval}h` : 'Disabled'}
          </Text>
        </View>
      </View>

      {/* Settings Modal */}
      <Modal
        visible={showSettingsModal}
        transparent={true}
        animationType="fade"
        onRequestClose={handleModalClose}
      >
        <View style={styles.settingsModalOverlay}>
          <View style={styles.settingsModalContent}>
            <View style={styles.settingsModalHeader}>
              <Text style={styles.settingsModalTitle}>
                {currentSettingMode === 'automatic' 
                  ? 'Maintain optimal soil moisture automatically'
                  : 'Set up regular watering intervals'}
              </Text>
              <TouchableOpacity
                style={styles.settingsModalCloseButton}
                onPress={handleModalClose}
              >
                <Icon name="close" size={24} color={COLORS.gray600} />
              </TouchableOpacity>
            </View>

            {/* Content */}
            <ScrollView 
              style={styles.settingsModalScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {currentSettingMode === 'automatic' ? (
                <>
                  {/* Target Moisture Section */}
                  <View style={styles.settingSection}>
                    <Text style={styles.settingSectionTitle}>Target Moisture</Text>
                    <Text style={styles.settingDescription}>
                      Set the ideal soil moisture level to maintain. The system will automatically water until soil moisture reaches this level.
                    </Text>
                    <View style={styles.settingInputContainer}>
                      <TextInput
                        style={styles.settingInput}
                        value={targetMoisture.toString()}
                        onChangeText={(value) => {
                          const numValue = value.replace(/[^0-9]/g, '');
                          setTargetMoisture(parseInt(numValue) || 0);
                        }}
                        keyboardType="numeric"
                        placeholder="50"
                      />
                      <Text style={styles.settingUnit}>%</Text>
                    </View>
                  </View>
                </>
              ) : (
                <>
                  {/* Interval Section */}
                  <View style={styles.settingSection}>
                    <Text style={styles.settingSectionTitle}>Watering Schedule</Text>
                    <Text style={styles.settingDescription}>
                      Set how often to water your plant automatically
                    </Text>
                    <View style={styles.settingInputContainer}>
                      <TextInput
                        style={styles.settingInput}
                        value={wateringInterval.toString()}
                        onChangeText={(value) => {
                          const numValue = value.replace(/[^0-9]/g, '');
                          setWateringInterval(parseInt(numValue) || 0);
                        }}
                        keyboardType="numeric"
                        placeholder="24"
                      />
                      <Text style={styles.settingUnit}>hours</Text>
                    </View>
                  </View>

                  {/* Volume Section */}
                  <View style={styles.settingSection}>
                    <Text style={styles.settingSectionTitle}>Water Amount</Text>
                    <Text style={styles.settingDescription}>
                      Set the amount of water for each watering cycle
                    </Text>
                    <View style={styles.settingInputContainer}>
                      <TextInput
                        style={styles.settingInput}
                        value={intervalVolume.toString()}
                        onChangeText={(value) => {
                          const numValue = value.replace(/[^0-9]/g, '');
                          setIntervalVolume(parseInt(numValue) || 0);
                        }}
                        keyboardType="numeric"
                        placeholder="100"
                      />
                      <Text style={styles.settingUnit}>ml</Text>
                    </View>
                  </View>
                </>
              )}
            </ScrollView>

            {/* Footer */}
            <View style={styles.settingsModalFooter}>
              <TouchableOpacity
                style={[styles.settingsModalButton, styles.settingsModalButtonCancel]}
                onPress={handleModalClose}
              >
                <Icon name="close-circle-outline" size={20} color={COLORS.text} style={styles.settingsModalButtonIcon} />
                <Text style={styles.settingsModalButtonTextCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.settingsModalButton, styles.settingsModalButtonSave]}
                onPress={handleSaveWateringSettings}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={COLORS.white} style={styles.settingsModalButtonIcon} />
                ) : (
                  <Icon name="check-circle-outline" size={20} color={COLORS.white} style={styles.settingsModalButtonIcon} />
                )}
                <Text style={styles.settingsModalButtonTextSave}>Save Settings</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Manual Watering Modal */}
      <Modal
        visible={showManualWateringModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowManualWateringModal(false)}
      >
        <View style={styles.manualModalOverlay}>
          <View style={styles.manualModalContent}>
            <View style={styles.manualModalHeader}>
              <Text style={styles.manualModalTitle}>Set Watering Parameters</Text>
              <TouchableOpacity 
                style={styles.manualModalCloseButton}
                onPress={() => setShowManualWateringModal(false)}
              >
                <Icon name="close" size={24} color={COLORS.gray600} />
              </TouchableOpacity>
            </View>

            <View style={styles.inputModeSelector}>
              <TouchableOpacity
                style={[
                  styles.modeButton,
                  inputType === 'volume' && styles.modeButtonActive
                ]}
                onPress={() => setInputType('volume')}
              >
                <Text style={[
                  styles.modeButtonText,
                  inputType === 'volume' && styles.modeButtonTextActive
                ]}>Volume (ml)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modeButton,
                  inputType === 'duration' && styles.modeButtonActive
                ]}
                onPress={() => setInputType('duration')}
              >
                <Text style={[
                  styles.modeButtonText,
                  inputType === 'duration' && styles.modeButtonTextActive
                ]}>Duration (s)</Text>
              </TouchableOpacity>
            </View>

            {inputType === 'volume' ? (
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Water Volume</Text>
                <View style={styles.volumeInputContainer}>
                  <TextInput
                    style={styles.volumeInput}
                    value={tempVolume}
                    onChangeText={handleVolumeChange}
                    keyboardType="decimal-pad"
                    placeholder="Enter volume"
                    placeholderTextColor={COLORS.textSecondary}
                  />
                  <Text style={styles.unit}>ml</Text>
                </View>
                <View style={styles.equivalentContainer}>
                  <Text style={styles.equivalentLabel}>Equivalent Duration:</Text>
                  <Text style={styles.equivalentValue}>{tempDuration} seconds</Text>
                </View>
              </View>
            ) : (
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Watering Duration</Text>
                <View style={styles.volumeInputContainer}>
                  <TextInput
                    style={styles.volumeInput}
                    value={tempDuration}
                    onChangeText={handleDurationChange}
                    keyboardType="decimal-pad"
                    placeholder="Enter duration"
                    placeholderTextColor={COLORS.textSecondary}
                  />
                  <Text style={styles.unit}>s</Text>
                </View>
                <View style={styles.equivalentContainer}>
                  <Text style={styles.equivalentLabel}>Equivalent Volume:</Text>
                  <Text style={styles.equivalentValue}>{tempVolume} ml</Text>
                </View>
              </View>
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowManualWateringModal(false)}
              >
                <Text style={[styles.modalButtonText, styles.cancelButtonText]}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton, loading && styles.buttonDisabled]}
                onPress={handleStartWatering}
                disabled={loading}
              >
                <Text style={styles.modalButtonText}>
                  {loading ? 'Starting...' : 'Start Watering'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLarge,
    padding: SIZES.paddingLarge,
    paddingBottom: SIZES.paddingLarge * 2,
    marginBottom: SIZES.marginLarge * 5,
    ...SHADOWS.medium,
  },
  title: {
    fontSize: FONTS.h3,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SIZES.marginLarge,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FONTS.body3,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: -SIZES.marginMedium,
    marginBottom: SIZES.marginLarge,
    fontStyle: 'italic',
  },
  controlSection: {
    marginBottom: SIZES.marginLarge,
  },
  controlHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.marginMedium,
  },
  controlTitle: {
    fontSize: FONTS.h4,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginLeft: SIZES.marginSmall,
  },
  waterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusMedium,
    paddingVertical: SIZES.paddingMedium,
    paddingHorizontal: SIZES.paddingLarge,
  },
  waterButtonActive: {
    backgroundColor: COLORS.danger,
  },
  waterButtonDisabled: {
    backgroundColor: COLORS.gray400,
  },
  waterButtonText: {
    fontSize: FONTS.body1,
    fontWeight: '600',
    color: COLORS.white,
    marginLeft: SIZES.marginSmall,
  },
  statusText: {
    fontSize: FONTS.body3,
    color: COLORS.primary,
    textAlign: 'center',
    marginTop: SIZES.marginSmall,
    fontWeight: '500',
  },
  automaticControl: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  automaticInfo: {
    flex: 1,
    marginRight: SIZES.marginMedium,
  },
  automaticDescription: {
    fontSize: FONTS.body3,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  needsWateringText: {
    fontSize: FONTS.body3,
    color: COLORS.danger,
    marginTop: SIZES.marginXS,
    fontWeight: '500',
  },
  statusSection: {
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200,
    paddingTop: SIZES.paddingMedium,
    marginTop: SIZES.marginMedium,
    paddingBottom: SIZES.paddingSmall,
  },
  statusTitle: {
    fontSize: FONTS.body1,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SIZES.marginSmall,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.marginXS,
    paddingVertical: SIZES.paddingXS,
  },
  statusLabel: {
    fontSize: FONTS.body2,
    color: COLORS.textSecondary,
  },
  statusValue: {
    fontSize: FONTS.body2,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  intervalEditButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SIZES.marginXS,
    paddingVertical: SIZES.paddingXS,
  },
  intervalEditText: {
    fontSize: FONTS.body3,
    color: COLORS.accent,
    marginLeft: SIZES.marginXS,
    fontWeight: '500',
  },
  nextWateringText: {
    fontSize: FONTS.body3,
    color: COLORS.textSecondary,
    marginTop: SIZES.marginXS,
    fontStyle: 'italic',
  },
  // Modal Styles
  settingsModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingsModalContent: {
    width: '90%',
    maxWidth: 400,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 20,
    ...SHADOWS.medium,
  },
  settingsModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  settingsModalTitle: {
    ...FONTS.h2,
    color: COLORS.text,
    fontWeight: '700',
    flex: 1,
  },
  settingsModalCloseButton: {
    padding: 8,
  },
  settingsModalScrollContent: {
    maxHeight: '80%',
  },
  settingSection: {
    marginBottom: 24,
    backgroundColor: COLORS.gray50,
    borderRadius: 12,
    padding: 16,
  },
  settingSectionTitle: {
    ...FONTS.h3,
    color: COLORS.text,
    marginBottom: 8,
    fontWeight: '600',
  },
  settingDescription: {
    ...FONTS.body4,
    color: COLORS.textSecondary,
    marginBottom: 16,
    lineHeight: 20,
  },
  settingInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    paddingHorizontal: 12,
    height: 48,
  },
  settingInput: {
    flex: 1,
    ...FONTS.body3,
    color: COLORS.text,
    padding: 0,
  },
  settingUnit: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    marginLeft: 8,
  },
  inputModeSelector: {
    flexDirection: 'row',
    margin: 24,
    marginTop: 16,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.gray50,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  modeButtonActive: {
    backgroundColor: COLORS.primary,
  },
  modeButtonText: {
    fontSize: SIZES.body2,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },
  modeButtonTextActive: {
    color: COLORS.white,
  },
  inputContainer: {
    padding: 24,
    paddingTop: 0,
  },
  inputLabel: {
    fontSize: SIZES.body1,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    marginBottom: 12,
  },
  volumeInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.gray50,
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.gray200,
  },
  volumeInput: {
    flex: 1,
    fontSize: SIZES.h2,
    fontFamily: FONTS.medium,
    color: COLORS.text,
    textAlign: 'center',
    padding: 0,
  },
  unit: {
    fontSize: SIZES.body1,
    fontFamily: FONTS.medium,
    color: COLORS.textSecondary,
    marginLeft: 8,
  },
  equivalentContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.gray50,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.gray200,
  },
  equivalentLabel: {
    fontSize: SIZES.body2,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  equivalentValue: {
    fontSize: SIZES.body1,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },
  modalButtons: {
    flexDirection: 'row',
    padding: 24,
    paddingTop: 8,
    gap: 16,
  },
  cancelButton: {
    backgroundColor: COLORS.gray50,
    borderWidth: 1,
    borderColor: COLORS.gray200,
  },
  confirmButton: {
    backgroundColor: COLORS.primary,
  },
  modalButtonText: {
    fontSize: SIZES.body1,
    fontFamily: FONTS.medium,
    color: COLORS.white,
  },
  cancelButtonText: {
    color: COLORS.gray600,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200,
    backgroundColor: COLORS.white,
    gap: 12,
  },
  modalButton: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.small,
  },
  modalButtonCancel: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.gray300,
    paddingHorizontal: 16,
    height: 44,
    backgroundColor: COLORS.white,
  },
  modalButtonSave: {
    backgroundColor: COLORS.primary,
  },
  modalButtonIcon: {
    marginRight: 8,
  },
  modalButtonTextCancel: {
    ...FONTS.body3,
    color: COLORS.text,
    fontWeight: '600',
  },
  modalButtonTextSave: {
    ...FONTS.body4,
    color: COLORS.white,
    fontWeight: '600',
  },
  sectionEditButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    backgroundColor: COLORS.gray50,
  },
  sectionEditButtonText: {
    fontSize: FONTS.body3,
    color: COLORS.textPrimary,
    marginLeft: SIZES.marginXS,
    fontWeight: '500',
  },
  manualModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  manualModalContent: {
    width: '90%',
    maxWidth: 400,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 20,
    ...SHADOWS.medium,
  },
  manualModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  manualModalTitle: {
    ...FONTS.h2,
    color: COLORS.text,
    fontWeight: '700',
  },
  manualModalCloseButton: {
    padding: 8,
  },
  manualModalCloseButtonText: {
    fontSize: 24,
    color: COLORS.gray600,
  },
  settingsModalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200,
  },
  settingsModalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    minWidth: 120,
  },
  settingsModalButtonCancel: {
    backgroundColor: COLORS.gray100,
  },
  settingsModalButtonSave: {
    backgroundColor: COLORS.primary,
  },
  settingsModalButtonIcon: {
    marginRight: 8,
  },
  settingsModalButtonTextCancel: {
    ...FONTS.body4,
    color: COLORS.text,
    fontWeight: '600',
  },
  settingsModalButtonTextSave: {
    ...FONTS.body4,
    color: COLORS.white,
    fontWeight: '600',
  },
});

export default WateringControls;
