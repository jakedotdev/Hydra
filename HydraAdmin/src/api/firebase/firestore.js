import firestore from '@react-native-firebase/firestore';

// Collection references
export const collections = {
  users: firestore().collection('users'),
  plants: firestore().collection('plants'),
};

// Firestore helper functions
export const firestoreHelpers = {
  addDocument: async (collection, data) => {
    try {
      const docRef = await collection.add(data);
      return { id: docRef.id, ...data };
    } catch (error) {
      console.error('Error adding document:', error);
      throw error;
    }
  },

  updateDocument: async (collection, id, data) => {
    try {
      await collection.doc(id).update(data);
      return { id, ...data };
    } catch (error) {
      console.error('Error updating document:', error);
      throw error;
    }
  },

  deleteDocument: async (collection, id) => {
    try {
      await collection.doc(id).delete();
      return id;
    } catch (error) {
      console.error('Error deleting document:', error);
      throw error;
    }
  },

  getDocument: async (collection, id) => {
    try {
      const doc = await collection.doc(id).get();
      return doc.exists ? { id: doc.id, ...doc.data() } : null;
    } catch (error) {
      console.error('Error getting document:', error);
      throw error;
    }
  },

  getAllDocuments: async (collection) => {
    try {
      const snapshot = await collection.get();
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error('Error getting all documents:', error);
      throw error;
    }
  },

  subscribeToCollection: (collection, callback) => {
    return collection.onSnapshot(
      (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        callback(data);
      },
      (error) => {
        console.error('Error subscribing to collection:', error);
      }
    );
  },
};

export default {
  collections,
  firestoreHelpers,
}; 