import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS, SHADOWS } from '../constants/theme';
import { formatSensorValue, getSensorStatus } from '../utils/sensorUtils';

const SensorCard = ({ 
  type, 
  value, 
  optimalRange,
  style 
}) => {
  // Determine icon based on sensor type
  const getIcon = () => {
    switch (type) {
      case 'soilMoisture':
        return 'water-percent';
      case 'temperature':
        return 'thermometer';
      case 'humidity':
        return 'water';
      default:
        return 'help-circle';
    }
  };

  // Get formatted title
  const getTitle = () => {
    switch (type) {
      case 'soilMoisture':
        return 'Soil Moisture';
      case 'temperature':
        return 'Temperature';
      case 'humidity':
        return 'Humidity';
      default:
        return type;
    }
  };

  // Get status of the sensor value
  const status = getSensorStatus(value, optimalRange);

  // Get color based on status
  const getStatusColor = () => {
    switch (status) {
      case 'optimal':
        return COLORS.success;
      case 'good':
        return COLORS.info;
      case 'warning':
        return COLORS.warning;
      case 'danger':
        return COLORS.danger;
      default:
        return COLORS.gray;
    }
  };

  // Get status text
  const getStatusText = () => {
    switch (status) {
      case 'optimal':
        return 'Optimal';
      case 'good':
        return 'Good';
      case 'warning':
        return 'Warning';
      case 'danger':
        return 'Critical';
      default:
        return 'Unknown';
    }
  };

  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconContainer}>
        <Icon name={getIcon()} size={24} color={getStatusColor()} />
      </View>
      
      <View style={styles.contentContainer}>
        <Text style={styles.title}>{getTitle()}</Text>
        <Text style={styles.value}>{formatSensorValue(type, value)}</Text>
        
        <View style={styles.rangeContainer}>
          <Text style={styles.rangeText}>
            Range: {formatSensorValue(type, optimalRange.min)} - {formatSensorValue(type, optimalRange.max)}
          </Text>
        </View>
      </View>
      
      <View style={[styles.statusContainer, { backgroundColor: getStatusColor() }]}>
        <Text style={styles.statusText}>{getStatusText()}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusMedium,
    padding: SIZES.paddingMedium,
    marginBottom: SIZES.marginMedium,
    ...SHADOWS.small,
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SIZES.marginMedium,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: FONTS.h5,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  value: {
    fontSize: FONTS.h3,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  rangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rangeText: {
    fontSize: FONTS.small,
    color: COLORS.textSecondary,
  },
  statusContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SIZES.paddingSmall,
    borderRadius: SIZES.radiusSmall,
    alignSelf: 'center',
  },
  statusText: {
    color: COLORS.white,
    fontSize: FONTS.small,
    fontWeight: '600',
  },
});

export default SensorCard;
