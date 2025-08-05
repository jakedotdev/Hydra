import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { firestore } from '../../config/firebase';

export const getUser = async (userId) => {
  try {
    const userDocRef = doc(firestore, 'users', userId);
    const userDoc = await getDoc(userDocRef);
    let userData = null;
    if (userDoc.exists()) {
      userData = userDoc.data();
    }
    // If not found, or displayName is missing or fallback, check admins collection
    if (!userData || !userData.displayName || (userData.displayName && userData.displayName === userData.email?.split('@')[0])) {
      const adminDocRef = doc(firestore, 'admins', userId);
      const adminDoc = await getDoc(adminDocRef);
      if (adminDoc.exists()) {
        const adminData = adminDoc.data();
        // Merge adminData into userData, prioritizing adminData fields
        userData = { ...userData, ...adminData };
      }
    }
    return userData;
  } catch (error) {
    console.error('Error getting user:', error);
    throw error;
  }
};

export const createUser = async (userId, userData) => {
  try {
    const userDocRef = doc(firestore, 'users', userId);
    await setDoc(userDocRef, {
      ...userData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    return userData;
  } catch (error) {
    console.error('Error creating user:', error);
    throw error;
  }
};

export const updateUser = async (userId, userData) => {
  try {
    const userDocRef = doc(firestore, 'users', userId);
    await updateDoc(userDocRef, {
      ...userData,
      updatedAt: new Date().toISOString()
    });
    return userData;
  } catch (error) {
    console.error('Error updating user:', error);
    throw error;
  }
};

export const getAllUsers = async () => {
  try {
    const usersCollection = collection(firestore, 'users');
    const snapshot = await getDocs(usersCollection);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('[HYDRA-ADMIN] Error getting all users:', error);
    throw error;
  }
};

export const deleteUser = async (uid) => {
  try {
    // First check if user exists in admins collection
    const adminDocRef = doc(firestore, 'admins', uid);
    const adminDoc = await getDoc(adminDocRef);
    
    if (adminDoc.exists()) {
      // Delete from admins collection
      await deleteDoc(adminDocRef);
      console.log('[HYDRA-ADMIN] Deleted admin user:', uid);
    }
    
    // Also delete from users collection (if exists)
    const userDocRef = doc(firestore, 'users', uid);
    const userDoc = await getDoc(userDocRef);
    
    if (userDoc.exists()) {
      await deleteDoc(userDocRef);
      console.log('[HYDRA-ADMIN] Deleted user from users collection:', uid);
    }
    
    // Note: Firebase Auth user deletion would require admin SDK
    // For now, we only delete the Firestore documents
    console.log('[HYDRA-ADMIN] User documents deleted successfully:', uid);
  } catch (error) {
    console.error('[HYDRA-ADMIN] Error deleting user:', error);
    throw error;
  }
};

export const subscribeToUsers = (callback) => {
  let unsubscribeUsers;
  let unsubscribeAdmins;

  // Helper to fetch and merge users and admins, then call the callback
  const fetchAndMergeUsersAndAdmins = async () => {
    try {
      const usersCollection = collection(firestore, 'users');
      const usersSnapshot = await getDocs(usersCollection);
      const users = usersSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        source: 'users'
      }));

      const adminsCollection = collection(firestore, 'admins');
      const adminsSnapshot = await getDocs(adminsCollection);
      const admins = adminsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        source: 'admins'
      }));

      // Merge users and admins, giving priority to admins
      const allUsers = [...users];
      admins.forEach(admin => {
        const existingUserIndex = allUsers.findIndex(user => user.id === admin.id);
        if (existingUserIndex >= 0) {
          allUsers[existingUserIndex] = admin;
        } else {
          allUsers.push(admin);
        }
      });

      callback(allUsers, null);
    } catch (error) {
      console.error('[HYDRA-ADMIN] Error merging users and admins:', error);
      callback([], error);
    }
  };

  // Subscribe to users collection
  unsubscribeUsers = onSnapshot(
    collection(firestore, 'users'),
    () => {
      fetchAndMergeUsersAndAdmins();
    },
    error => {
      console.error('[HYDRA-ADMIN] Error in users subscription:', error);
      callback([], error);
    }
  );

  // Subscribe to admins collection
  unsubscribeAdmins = onSnapshot(
    collection(firestore, 'admins'),
    () => {
      fetchAndMergeUsersAndAdmins();
    },
    error => {
      console.error('[HYDRA-ADMIN] Error in admins subscription:', error);
      callback([], error);
    }
  );

  return () => {
    if (unsubscribeUsers) unsubscribeUsers();
    if (unsubscribeAdmins) unsubscribeAdmins();
  };
};

export const getUserPlants = async (userId) => {
  try {
    const userPlantsCollection = collection(firestore, 'users', userId, 'plants');
    const snapshot = await getDocs(userPlantsCollection);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('[HYDRA-ADMIN] Error getting user plants:', error);
    throw error;
  }
};

export const getUserWateringHistory = async (userId) => {
  try {
    const wateringHistoryCollection = collection(firestore, 'users', userId, 'wateringHistory');
    const wateringQuery = query(wateringHistoryCollection, orderBy('timestamp', 'desc'), limit(50));
    const snapshot = await getDocs(wateringQuery);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('[HYDRA-ADMIN] Error getting watering history:', error);
    throw error;
  }
};

export const getUserPlantSettings = async (userId, plantId) => {
  try {
    const plantSettingsDoc = doc(firestore, 'users', userId, 'plantSettings', plantId);
    const docSnap = await getDoc(plantSettingsDoc);
    
    if (!docSnap.exists()) {
      return null;
    }
    return {
      id: docSnap.id,
      ...docSnap.data()
    };
  } catch (error) {
    console.error('[HYDRA-ADMIN] Error getting plant settings:', error);
    throw error;
  }
}; 