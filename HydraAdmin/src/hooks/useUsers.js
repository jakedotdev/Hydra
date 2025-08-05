import { useState, useEffect } from 'react';
import { userService } from '../api/services';

const useUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        setLoading(true);
        const usersData = await userService.getAllUsers();
        setUsers(usersData);
        setError(null);
      } catch (err) {
        setError('Failed to load users');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadUsers();

    // Subscribe to real-time updates
    const unsubscribe = userService.subscribeToUsers((updatedUsers) => {
      setUsers(updatedUsers);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const createUser = async (userData) => {
    try {
      const newUser = await userService.createUser(userData);
      setUsers((prevUsers) => [...prevUsers, newUser]);
      return newUser;
    } catch (err) {
      setError('Failed to create user');
      console.error(err);
      throw err;
    }
  };

  const updateUser = async (userId, userData) => {
    try {
      const updatedUser = await userService.updateUser(userId, userData);
      setUsers((prevUsers) =>
        prevUsers.map((user) =>
          user.id === userId ? { ...user, ...updatedUser } : user
        )
      );
      return updatedUser;
    } catch (err) {
      setError('Failed to update user');
      console.error(err);
      throw err;
    }
  };

  const deleteUser = async (userId) => {
    try {
      await userService.deleteUser(userId);
      setUsers((prevUsers) => prevUsers.filter((user) => user.id !== userId));
    } catch (err) {
      setError('Failed to delete user');
      console.error(err);
      throw err;
    }
  };

  const getUserPlants = async (userId) => {
    try {
      return await userService.getUserPlants(userId);
    } catch (err) {
      setError('Failed to get user plants');
      console.error(err);
      throw err;
    }
  };

  const getUserWateringHistory = async (userId) => {
    try {
      return await userService.getUserWateringHistory(userId);
    } catch (err) {
      setError('Failed to get user watering history');
      console.error(err);
      throw err;
    }
  };

  return {
    users,
    loading,
    error,
    createUser,
    updateUser,
    deleteUser,
    getUserPlants,
    getUserWateringHistory,
  };
};

export default useUsers; 