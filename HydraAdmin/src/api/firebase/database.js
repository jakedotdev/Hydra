import database from '@react-native-firebase/database';

// Database references
export const databaseRefs = {
  plants: database().ref('plants'),
  sensors: database().ref('sensors'),
  pumps: database().ref('pumps'),
  wateringHistory: database().ref('wateringHistory'),
};

// Realtime Database helper functions
export const databaseHelpers = {
  getData: async (ref) => {
    try {
      const snapshot = await ref.once('value');
      return snapshot.val();
    } catch (error) {
      console.error('Error getting data:', error);
      throw error;
    }
  },

  setData: async (ref, data) => {
    try {
      await ref.set(data);
      return data;
    } catch (error) {
      console.error('Error setting data:', error);
      throw error;
    }
  },

  updateData: async (ref, data) => {
    try {
      await ref.update(data);
      return data;
    } catch (error) {
      console.error('Error updating data:', error);
      throw error;
    }
  },

  deleteData: async (ref) => {
    try {
      await ref.remove();
      return true;
    } catch (error) {
      console.error('Error deleting data:', error);
      throw error;
    }
  },

  subscribeToData: (ref, callback) => {
    return ref.on('value', 
      (snapshot) => {
        callback(snapshot.val());
      },
      (error) => {
        console.error('Error subscribing to data:', error);
      }
    );
  },
};

export default {
  databaseRefs,
  databaseHelpers,
}; 