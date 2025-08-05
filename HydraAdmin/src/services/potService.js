import { getDatabase, ref, get, set, remove } from 'firebase/database';
import { database } from '../config/firebase';

export const checkPotHealth = async (potId) => {
  try {
    const potRef = ref(database, `/${potId}`);
    const snapshot = await get(potRef);
    
    if (snapshot.exists()) {
      const potData = snapshot.val();
      return {
        id: potId,
        ...potData,
        isHealthy: potData.soilMoisture > 30 && potData.temperature < 35
      };
    }
    
    return null;
  } catch (error) {
    console.error('Error checking pot health:', error);
    throw error;
  }
};

export const getPotData = async (potId) => {
  try {
    const potRef = ref(database, `/${potId}`);
    const snapshot = await get(potRef);
    
    if (snapshot.exists()) {
      return {
        id: potId,
        ...snapshot.val()
      };
    }
    
    return null;
  } catch (error) {
    console.error('Error getting pot data:', error);
    throw error;
  }
};

export const updatePotData = async (potId, data) => {
  try {
    const potRef = ref(database, `/${potId}`);
    await set(potRef, data);
    return { id: potId, ...data };
  } catch (error) {
    console.error('Error updating pot data:', error);
    throw error;
  }
};

export const deletePot = async (potId) => {
  try {
    const potRef = ref(database, `/${potId}`);
    await remove(potRef);
    return true;
  } catch (error) {
    console.error('Error deleting pot:', error);
    throw error;
  }
};