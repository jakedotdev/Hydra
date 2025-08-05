import { getDatabase, ref, onValue, get, set, push, remove, update } from 'firebase/database';
import { getFirestore, collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, onSnapshot, serverTimestamp, query, where, orderBy, limit } from 'firebase/firestore';
import { database, firestore } from '../../config/firebase';

let firestoreInstance;
let databaseInstance;
let plantsCollection;

const initializeServices = async () => {
  if (!firestoreInstance) {
    firestoreInstance = firestore;
    databaseInstance = database;
    plantsCollection = collection(firestoreInstance, 'plants');
  }
  return { firestore: firestoreInstance, database: databaseInstance, plantsCollection };
};

export const plantService = {
  // Plant management
  getAllPlants: async () => {
    try {
      const { plantsCollection } = await initializeServices();
      const snapshot = await getDocs(plantsCollection);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error('Error getting all plants:', error);
      throw error;
    }
  },

  getPlant: async (plantId) => {
    try {
      const { plantsCollection } = await initializeServices();
      const docRef = doc(plantsCollection, plantId);
      const docSnap = await getDoc(docRef);
      return docSnap.exists ? { id: docSnap.id, ...docSnap.data() } : null;
    } catch (error) {
      console.error('Error getting plant:', error);
      throw error;
    }
  },

  createPlant: async (plantData) => {
    try {
      const { plantsCollection } = await initializeServices();
      const docRef = await addDoc(plantsCollection, {
        ...plantData,
        createdAt: serverTimestamp(),
        wateringCount: 0,
        status: 'active',
      });
      return { id: docRef.id, ...plantData };
    } catch (error) {
      console.error('Error creating plant:', error);
      throw error;
    }
  },

  updatePlant: async (plantId, plantData) => {
    try {
      const { plantsCollection } = await initializeServices();
      const docRef = doc(plantsCollection, plantId);
      await updateDoc(docRef, {
        ...plantData,
        updatedAt: serverTimestamp(),
      });
      return { id: plantId, ...plantData };
    } catch (error) {
      console.error('Error updating plant:', error);
      throw error;
    }
  },

  deletePlant: async (plantId) => {
    try {
      const { plantsCollection } = await initializeServices();
      const docRef = doc(plantsCollection, plantId);
      await deleteDoc(docRef);
      return plantId;
    } catch (error) {
      console.error('Error deleting plant:', error);
      throw error;
    }
  },

  // Real-time subscriptions
  subscribeToPlants: async (callback) => {
    const { plantsCollection } = await initializeServices();
    return onSnapshot(plantsCollection,
      (snapshot) => {
        const plants = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        callback(plants);
      },
      (error) => {
        console.error('Error subscribing to plants:', error);
      }
    );
  },

  // Sensor data
  getPlantSensorData: async (plantId) => {
    try {
      const { database } = await initializeServices();
      const sensorRef = ref(database, `sensors/${plantId}`);
      const snapshot = await get(sensorRef);
      return snapshot.val();
    } catch (error) {
      console.error('Error getting plant sensor data:', error);
      throw error;
    }
  },

  subscribeToPlantSensorData: async (plantId, callback) => {
    const { database } = await initializeServices();
    const sensorRef = ref(database, `sensors/${plantId}`);
    return onValue(sensorRef,
      (snapshot) => {
        callback(snapshot.val());
      },
      (error) => {
        console.error('Error subscribing to plant sensor data:', error);
      }
    );
  },

  // Pump control
  togglePump: async (plantId, status) => {
    try {
      const { database } = await initializeServices();
      const pumpRef = ref(database, `pumps/${plantId}`);
      await set(pumpRef, {
        status,
        lastUpdated: serverTimestamp(),
      });
      return status;
    } catch (error) {
      console.error('Error toggling pump:', error);
      throw error;
    }
  },

  getPumpStatus: async (plantId) => {
    try {
      const { database } = await initializeServices();
      const pumpRef = ref(database, `pumps/${plantId}`);
      const snapshot = await get(pumpRef);
      return snapshot.val();
    } catch (error) {
      console.error('Error getting pump status:', error);
      throw error;
    }
  },

  subscribeToPumpStatus: async (plantId, callback) => {
    const { database } = await initializeServices();
    const pumpRef = ref(database, `pumps/${plantId}`);
    return onValue(pumpRef,
      (snapshot) => {
        callback(snapshot.val());
      },
      (error) => {
        console.error('Error subscribing to pump status:', error);
      }
    );
  },

  // Watering history
  getWateringHistory: async (plantId) => {
    try {
      const { firestore } = await initializeServices();
      const historyCollection = collection(firestore, 'wateringHistory');
      const q = query(
        historyCollection,
        where('plantId', '==', plantId),
        orderBy('timestamp', 'desc')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error('Error getting watering history:', error);
      throw error;
    }
  },

  subscribeToWateringHistory: async (plantId, callback) => {
    const { firestore } = await initializeServices();
    const historyCollection = collection(firestore, 'wateringHistory');
    const q = query(
      historyCollection,
      where('plantId', '==', plantId),
      orderBy('timestamp', 'desc')
    );
    return onSnapshot(q,
      (snapshot) => {
        const history = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        callback(history);
      },
      (error) => {
        console.error('Error subscribing to watering history:', error);
      }
    );
  },

  // Historical data
  getHistoricalData: async (plantId, timeRange = 'day') => {
    try {
      const { firestore } = await initializeServices();
      const now = new Date();
      let startTime;

      switch (timeRange) {
        case 'day':
          startTime = new Date(now.setDate(now.getDate() - 1));
          break;
        case 'week':
          startTime = new Date(now.setDate(now.getDate() - 7));
          break;
        case 'month':
          startTime = new Date(now.setMonth(now.getMonth() - 1));
          break;
        default:
          startTime = new Date(now.setDate(now.getDate() - 1));
      }

      const dataCollection = collection(firestore, 'sensorData');
      const q = query(
        dataCollection,
        where('plantId', '==', plantId),
        where('timestamp', '>=', startTime),
        orderBy('timestamp', 'asc')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error('Error getting historical data:', error);
      throw error;
    }
  },
};

export default plantService; 