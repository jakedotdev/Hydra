import { ALERT_THRESHOLDS } from '../constants/plants';

/**
 * Determines if a sensor value is within the optimal range for a plant
 * @param {number} value - The current sensor value
 * @param {Object} optimalRange - The optimal range for the plant
 * @returns {string} - 'optimal', 'warning', or 'danger'
 */
export const getSensorStatus = (value, optimalRange) => {
  const { min, max, ideal } = optimalRange;
  
  // Check if value is within optimal range
  if (value >= min && value <= max) {
    // Further refine to check how close to ideal
    const idealDiff = Math.abs(value - ideal);
    const rangeDiff = (max - min) / 2;
    
    // If within 20% of ideal, it's optimal
    if (idealDiff <= rangeDiff * 0.2) {
      return 'optimal';
    }
    
    return 'good';
  }
  
  // Check if value is slightly outside optimal range
  const buffer = (max - min) * 0.2;
  if (value >= min - buffer && value <= max + buffer) {
    return 'warning';
  }
  
  // Value is far outside optimal range
  return 'danger';
};

/**
 * Formats sensor data for display
 * @param {string} type - The type of sensor ('soilMoisture', 'temperature', 'humidity')
 * @param {number} value - The sensor value
 * @returns {string} - Formatted string with units
 */
export const formatSensorValue = (type, value) => {
  switch (type) {
    case 'soilMoisture':
      return `${value}%`;
    case 'temperature':
      return `${value}°C`;
    case 'humidity':
      return `${value}%`;
    default:
      return `${value}`;
  }
};

/**
 * Determines if a plant needs watering based on soil moisture
 * @param {number} soilMoisture - Current soil moisture percentage
 * @param {Object} optimalConditions - The plant's optimal conditions
 * @returns {boolean} - Whether the plant needs watering
 */
export const needsWatering = (soilMoisture, optimalConditions) => {
  return soilMoisture < optimalConditions.soilMoisture.min;
};

/**
 * Checks if any sensor values are at alert levels
 * @param {Object} sensorData - Current sensor readings
 * @returns {Object} - Alert status for each sensor type
 */
export const checkAlertStatus = (sensorData) => {
  const { soilMoisture, temperature, humidity } = sensorData;
  
  return {
    soilMoisture: 
      soilMoisture < ALERT_THRESHOLDS.SOIL_MOISTURE_LOW ? 'low' :
      soilMoisture > ALERT_THRESHOLDS.SOIL_MOISTURE_HIGH ? 'high' : 'normal',
    
    temperature:
      temperature < ALERT_THRESHOLDS.TEMPERATURE_LOW ? 'low' :
      temperature > ALERT_THRESHOLDS.TEMPERATURE_HIGH ? 'high' : 'normal',
    
    humidity:
      humidity < ALERT_THRESHOLDS.HUMIDITY_LOW ? 'low' :
      humidity > ALERT_THRESHOLDS.HUMIDITY_HIGH ? 'high' : 'normal',
  };
};

/**
 * Generates a recommendation based on sensor data and plant requirements
 * @param {Object} sensorData - Current sensor readings
 * @param {Object} plant - Plant data with optimal conditions
 * @returns {string} - Recommendation message
 */
export const generateRecommendation = (sensorData, plant) => {
  const { soilMoisture, temperature, humidity } = sensorData;
  const { optimalConditions } = plant;
  
  // Check soil moisture first (most critical)
  if (soilMoisture < optimalConditions.soilMoisture.min) {
    return `${plant.name} needs watering. Soil moisture is too low.`;
  }
  
  if (soilMoisture > optimalConditions.soilMoisture.max) {
    return `${plant.name} is overwatered. Allow soil to dry out.`;
  }
  
  // Check temperature
  if (temperature < optimalConditions.temperature.min) {
    return `${plant.name} is too cold. Increase temperature if possible.`;
  }
  
  if (temperature > optimalConditions.temperature.max) {
    return `${plant.name} is too hot. Decrease temperature if possible.`;
  }
  
  // Check humidity
  if (humidity < optimalConditions.humidity.min) {
    return `${plant.name} needs more humidity. Consider misting.`;
  }
  
  if (humidity > optimalConditions.humidity.max) {
    return `${plant.name} has too much humidity. Improve air circulation.`;
  }
  
  // All conditions are within optimal ranges
  return `${plant.name} is doing well! All conditions are optimal.`;
};
