import { useState, useEffect } from 'react';
import { plantService } from '../api/services';

const usePlants = () => {
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadPlants = async () => {
      try {
        setLoading(true);
        const plantsData = await plantService.getAllPlants();
        setPlants(plantsData);
        setError(null);
      } catch (err) {
        setError('Failed to load plants');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadPlants();

    // Subscribe to real-time updates
    const unsubscribe = plantService.subscribeToPlants((updatedPlants) => {
      setPlants(updatedPlants);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const createPlant = async (plantData) => {
    try {
      const newPlant = await plantService.createPlant(plantData);
      setPlants((prevPlants) => [...prevPlants, newPlant]);
      return newPlant;
    } catch (err) {
      setError('Failed to create plant');
      console.error(err);
      throw err;
    }
  };

  const updatePlant = async (plantId, plantData) => {
    try {
      const updatedPlant = await plantService.updatePlant(plantId, plantData);
      setPlants((prevPlants) =>
        prevPlants.map((plant) =>
          plant.id === plantId ? { ...plant, ...updatedPlant } : plant
        )
      );
      return updatedPlant;
    } catch (err) {
      setError('Failed to update plant');
      console.error(err);
      throw err;
    }
  };

  const deletePlant = async (plantId) => {
    try {
      await plantService.deletePlant(plantId);
      setPlants((prevPlants) => prevPlants.filter((plant) => plant.id !== plantId));
    } catch (err) {
      setError('Failed to delete plant');
      console.error(err);
      throw err;
    }
  };

  const togglePump = async (plantId, status) => {
    try {
      await plantService.togglePump(plantId, status);
    } catch (err) {
      setError('Failed to toggle pump');
      console.error(err);
      throw err;
    }
  };

  return {
    plants,
    loading,
    error,
    createPlant,
    updatePlant,
    deletePlant,
    togglePump,
  };
};

export default usePlants; 