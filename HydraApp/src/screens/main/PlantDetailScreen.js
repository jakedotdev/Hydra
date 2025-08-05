import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS, SHADOWS } from '../../constants/theme';
import SensorCard from '../../components/SensorCard';
import Button from '../../components/Button';
import PlantImage from '../../components/PlantImage';
import { generateRecommendation } from '../../utils/sensorUtils';
import { subscribePlantSensorData, subscribePumpStatus, togglePump } from '../../services/databaseService';
import { useAuth } from '../../context/AuthContext';
import { convertForDisplay } from '../../utils/measurementUtils';

const PlantDetailScreen = ({ route, navigation }) => {
  const { plant } = route.params;
  const { user } = useAuth();
  const [sensorData, setSensorData] = useState({
    soilMoisture: 0,
    temperature: 0,
    humidity: 0
  });
  const [pumpStatus, setPumpStatus] = useState('off');
  const [loading, setLoading] = useState(false);
  const [formattedValues, setFormattedValues] = useState({
    temperature: '',
    moisture: '',
    humidity: '',
    wateringVolume: '',
  });

  // Subscribe to sensor data
  useEffect(() => {
    if (plant.potId) {
      const unsubscribeSensor = subscribePlantSensorData(plant.potId, (data) => {
        setSensorData(data);
      });

      const unsubscribePump = subscribePumpStatus(plant.potId, (status) => {
        setPumpStatus(status.status);
      });

      return () => {
        unsubscribeSensor();
        unsubscribePump();
      };
    }
  }, [plant.potId]);

  // Update formatted values without measurement conversion
  useEffect(() => {
    const updateFormattedValues = async () => {
      if (!sensorData) return;

      const formatted = {
        temperature: `${sensorData.temperature}°C`,
        moisture: `${sensorData.soilMoisture}%`,
        humidity: `${sensorData.humidity}%`,
        wateringVolume: `${plant.wateringVolume} ml`,
      };

      setFormattedValues(formatted);
    };

    updateFormattedValues();
  }, [sensorData, plant.wateringVolume]);

  const handleWatering = async () => {
    if (!user) {
      Alert.alert('Error', 'You must be logged in to water plants');
      return;
    }

    setLoading(true);
    try {
      if (pumpStatus === 'off') {
        await togglePump(plant.id, true, user.uid);
      } else {
        await togglePump(plant.id, false, user.uid);
      }
    } catch (error) {
      console.error('Error toggling pump:', error);
      Alert.alert('Error', 'Failed to control watering. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={COLORS.primary} barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-left" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{plant.name}</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.imageContainer}>
          <PlantImage
            plantId={plant.id}
            imageUrl={plant.imageUrl}
            imageBase64={plant.imageBase64}
            size="large"
            editable={true}
            style={styles.plantImage}
          />
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.plantName}>{plant.name}</Text>
          <Text style={styles.plantDescription}>{plant.description}</Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Current Conditions</Text>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Icon name="thermometer" size={24} color={COLORS.primary} />
            <Text style={styles.infoText}>Temperature: {formattedValues.temperature}</Text>
          </View>
          <View style={styles.infoRow}>
            <Icon name="water" size={24} color={COLORS.primary} />
            <Text style={styles.infoText}>Soil Moisture: {formattedValues.moisture}</Text>
          </View>
          <View style={styles.infoRow}>
            <Icon name="water-percent" size={24} color={COLORS.primary} />
            <Text style={styles.infoText}>Humidity: {formattedValues.humidity}</Text>
          </View>
          <View style={styles.infoRow}>
            <Icon name="cup-water" size={24} color={COLORS.primary} />
            <Text style={styles.infoText}>Watering Volume: {formattedValues.wateringVolume}</Text>
          </View>
        </View>

        <SensorCard
          type="soilMoisture"
          value={sensorData.soilMoisture}
          optimalRange={plant.optimalConditions.soilMoisture}
        />

        <SensorCard
          type="temperature"
          value={sensorData.temperature}
          optimalRange={plant.optimalConditions.temperature}
        />

        <SensorCard
          type="humidity"
          value={sensorData.humidity}
          optimalRange={plant.optimalConditions.humidity}
        />

        <View style={styles.recommendationContainer}>
          <Text style={styles.recommendationTitle}>Recommendation</Text>
          <Text style={styles.recommendationText}>
            {generateRecommendation(sensorData, plant)}
          </Text>
        </View>

        <View style={styles.wateringContainer}>
          <View style={styles.wateringInfo}>
            <Text style={styles.wateringTitle}>Watering</Text>
            <Text style={styles.wateringStatus}>
              Pump Status: {pumpStatus === 'on' ? 'Active' : 'Inactive'}
            </Text>
            <Text style={styles.wateringTips}>{plant.wateringTips}</Text>
          </View>

          <Button
            title={loading ? "Watering..." : "Water Now"}
            onPress={handleWatering}
            disabled={loading || pumpStatus === 'on'}
            loading={loading}
            style={styles.waterButton}
          />
        </View>

        <TouchableOpacity
          style={styles.historyButton}
          onPress={() => navigation.navigate('History', { plantId: plant.id })}
        >
          <Text style={styles.historyButtonText}>View Watering History</Text>
          <Icon name="chevron-right" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SIZES.paddingMedium,
    paddingVertical: SIZES.paddingMedium,
  },
  backButton: {
    padding: SIZES.paddingSmall,
  },
  headerTitle: {
    fontSize: FONTS.h4,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  headerRight: {
    width: 40,
  },
  scrollContent: {
    paddingBottom: SIZES.paddingLarge,
  },
  imageContainer: {
    width: '100%',
    height: 200,
    backgroundColor: COLORS.lightGray,
  },
  plantImage: {
    width: '100%',
    height: '100%',
  },
  infoContainer: {
    padding: SIZES.paddingLarge,
  },
  plantName: {
    fontSize: FONTS.h2,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SIZES.marginSmall,
  },
  plantDescription: {
    fontSize: FONTS.body2,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  sectionHeader: {
    paddingHorizontal: SIZES.paddingLarge,
    marginBottom: SIZES.marginMedium,
  },
  sectionTitle: {
    fontSize: FONTS.h3,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  recommendationContainer: {
    margin: SIZES.marginLarge,
    padding: SIZES.paddingMedium,
    backgroundColor: COLORS.primaryLight,
    borderRadius: SIZES.radiusMedium,
    ...SHADOWS.small,
  },
  recommendationTitle: {
    fontSize: FONTS.h4,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SIZES.marginSmall,
  },
  recommendationText: {
    fontSize: FONTS.body2,
    color: COLORS.textPrimary,
    lineHeight: 22,
  },
  wateringContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SIZES.marginLarge,
    marginBottom: SIZES.marginLarge,
    padding: SIZES.paddingMedium,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusMedium,
    ...SHADOWS.small,
  },
  wateringInfo: {
    flex: 1,
    marginRight: SIZES.marginMedium,
  },
  wateringTitle: {
    fontSize: FONTS.h4,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SIZES.marginSmall,
  },
  wateringStatus: {
    fontSize: FONTS.body3,
    color: COLORS.textSecondary,
    marginBottom: SIZES.marginSmall,
  },
  wateringTips: {
    fontSize: FONTS.body3,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  waterButton: {
    minWidth: 100,
  },
  historyButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: SIZES.marginLarge,
    padding: SIZES.paddingMedium,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusMedium,
    ...SHADOWS.small,
  },
  historyButtonText: {
    fontSize: FONTS.body2,
    fontWeight: '500',
    color: COLORS.primary,
  },
  infoCard: {
    margin: SIZES.marginLarge,
    padding: SIZES.paddingMedium,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusMedium,
    ...SHADOWS.small,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.marginSmall,
  },
  infoText: {
    fontSize: FONTS.body2,
    color: COLORS.textPrimary,
    marginLeft: SIZES.marginSmall,
  },
});

export default PlantDetailScreen;
