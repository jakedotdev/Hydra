import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getMeasurementUnit } from '../utils/measurementUtils';

const MeasurementContext = createContext();

export const MeasurementProvider = ({ children }) => {
  const [measurementUnit, setMeasurementUnit] = useState('metric');

  useEffect(() => {
    // Load measurement unit from storage on mount
    const loadMeasurementUnit = async () => {
      const unit = await getMeasurementUnit();
      setMeasurementUnit(unit);
    };
    loadMeasurementUnit();
  }, []);

  const updateMeasurementUnit = async (unit) => {
    try {
      setMeasurementUnit(unit);
      const settings = await AsyncStorage.getItem('appSettings');
      const parsedSettings = settings ? JSON.parse(settings) : {};
      await AsyncStorage.setItem('appSettings', JSON.stringify({
        ...parsedSettings,
        measurementUnit: unit,
      }));
    } catch (error) {
      console.error('Error updating measurement unit:', error);
    }
  };

  return (
    <MeasurementContext.Provider value={{ measurementUnit, updateMeasurementUnit }}>
      {children}
    </MeasurementContext.Provider>
  );
};

export const useMeasurement = () => {
  const context = useContext(MeasurementContext);
  if (!context) {
    throw new Error('useMeasurement must be used within a MeasurementProvider');
  }
  return context;
}; 