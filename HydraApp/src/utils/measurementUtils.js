import AsyncStorage from '@react-native-async-storage/async-storage';

// Conversion functions
export const celsiusToFahrenheit = (celsius) => {
  return (celsius * 9/5) + 32;
};

export const fahrenheitToCelsius = (fahrenheit) => {
  return (fahrenheit - 32) * 5/9;
};

export const mlToLiters = (ml) => {
  return ml / 1000;
};

export const litersToMl = (liters) => {
  return liters * 1000;
};

// Format functions
export const formatTemperature = (value, unit) => {
  const numValue = parseFloat(value);
  if (isNaN(numValue)) return '--';
  
  if (unit === 'metric') {
    return `${numValue.toFixed(1)}°C`;
  } else {
    const fahrenheit = celsiusToFahrenheit(numValue);
    return `${fahrenheit.toFixed(1)}°F`;
  }
};

export const formatVolume = (value, unit) => {
  const numValue = parseFloat(value);
  if (isNaN(numValue)) return '--';
  
  if (unit === 'metric') {
    if (numValue >= 1000) {
      return `${mlToLiters(numValue).toFixed(2)} L`;
    }
    return `${numValue.toFixed(0)} ml`;
  } else {
    const ounces = numValue * 0.033814; // Convert ml to oz
    return `${ounces.toFixed(1)} oz`;
  }
};

// Get current measurement unit
export const getMeasurementUnit = async () => {
  try {
    const settings = await AsyncStorage.getItem('appSettings');
    if (settings) {
      const parsedSettings = JSON.parse(settings);
      return parsedSettings.measurementUnit || 'metric';
    }
    return 'metric';
  } catch (error) {
    console.error('Error getting measurement unit:', error);
    return 'metric';
  }
};

// Convert value based on current unit
export const convertValue = async (value, type) => {
  const unit = await getMeasurementUnit();
  
  if (type === 'temperature') {
    if (unit === 'metric') {
      return value; // Return as Celsius
    } else {
      return celsiusToFahrenheit(value); // Convert to Fahrenheit
    }
  } else if (type === 'volume') {
    if (unit === 'metric') {
      return value; // Return as ml
    } else {
      return value * 0.033814; // Convert to oz
    }
  }
  
  return value;
};

// Convert value for display
export const convertForDisplay = async (value, type) => {
  const unit = await getMeasurementUnit();
  
  if (type === 'temperature') {
    return formatTemperature(value, unit);
  } else if (type === 'volume') {
    return formatVolume(value, unit);
  }
  
  return value;
}; 