import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Alert,
  ActivityIndicator,
  TextInput,
  RefreshControl,
  Image,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS } from '../../constants/theme';
import LinearGradient from 'react-native-linear-gradient';
import { collection, getDocs, deleteDoc, doc, query, orderBy, where } from 'firebase/firestore';
import { firestore } from '../../config/firebase';
import Plant, { PLANT_CATEGORIES, LIGHT_REQUIREMENTS, WATERING_NEEDS } from '../../models/Plant';
import SoilTypeModal from '../../components/SoilTypeModal';

const PlantsScreen = () => {
  const navigation = useNavigation();
  const [plants, setPlants] = useState([]);
  const [filteredPlants, setFilteredPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedSoilType, setSelectedSoilType] = useState('All');
  const [showSoilModal, setShowSoilModal] = useState(false);
  const [selectedSoilForModal, setSelectedSoilForModal] = useState(null);
  const [soilTypes, setSoilTypes] = useState([]);

  // Load soil types from Firestore
  const loadSoilTypes = async () => {
    try {
      const soilTypesRef = collection(firestore, 'soilTypes');
      const q = query(soilTypesRef, orderBy('name', 'asc'));
      const querySnapshot = await getDocs(q);
      
      const soilTypesData = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        soilTypesData.push(data.name);
      });

      setSoilTypes(soilTypesData);
    } catch (error) {
      console.error('[HYDRA-ADMIN] Error loading soil types:', error);
      // Use fallback soil types if Firestore fails
      setSoilTypes([
        'Alfisols', 'Andisols', 'Aridisols', 'Entisols', 'Gelisols', 
        'Histosols', 'Inceptisols', 'Mollisols', 'Oxisols', 'Spodosols', 
        'Ultisols', 'Vertisols'
      ]);
    }
  };

  // Load plants from Firestore
  const loadPlants = async () => {
    try {
      setLoading(true);
      const plantsRef = collection(firestore, 'plants');
      const q = query(plantsRef, orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      
      const plantsData = [];
      querySnapshot.forEach((doc) => {
        const plant = Plant.fromFirestore(doc);
        plantsData.push(plant);
      });

      setPlants(plantsData);
      setFilteredPlants(plantsData);
    } catch (error) {
      console.error('[HYDRA-ADMIN] Error loading plants:', error);
      Alert.alert('Error', 'Failed to load plants. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Refresh plants
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadPlants(), loadSoilTypes()]);
    setRefreshing(false);
  }, []);

  // Load plants and soil types when screen focuses
  useFocusEffect(
    useCallback(() => {
      loadPlants();
      loadSoilTypes();
    }, [])
  );

  // Filter and search plants
  useEffect(() => {
    let filtered = plants;

    // Apply category filter
    if (selectedCategory !== 'All') {
      filtered = filtered.filter(plant => plant.category === selectedCategory);
    }

    // Apply soil type filter
    if (selectedSoilType !== 'All') {
      filtered = filtered.filter(plant => plant.bestSoilType === selectedSoilType);
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(plant => 
        plant.commonName.toLowerCase().includes(query) ||
        plant.localName.toLowerCase().includes(query) ||
        plant.scientificName.toLowerCase().includes(query) ||
        plant.category.toLowerCase().includes(query) ||
        (plant.bestSoilType && plant.bestSoilType.toLowerCase().includes(query)) ||
        (plant.tags && plant.tags.some(tag => tag.toLowerCase().includes(query)))
      );
    }

    setFilteredPlants(filtered);
  }, [plants, selectedCategory, selectedSoilType, searchQuery]);

  // Delete plant
  const deletePlant = async (plantId) => {
    Alert.alert(
      'Delete Plant',
      'Are you sure you want to delete this plant? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(firestore, 'plants', plantId));
              await loadPlants();
              Alert.alert('Success', 'Plant deleted successfully');
            } catch (error) {
              console.error('[HYDRA-ADMIN] Error deleting plant:', error);
              Alert.alert('Error', 'Failed to delete plant. Please try again.');
            }
          },
        },
      ]
    );
  };

  // Get light requirement icon and color
  const getLightRequirementDisplay = (lightRequirement) => {
    const requirement = LIGHT_REQUIREMENTS.find(r => r.value === lightRequirement);
    return requirement || { icon: '☀️', label: 'Unknown', description: '' };
  };

  // Get watering needs display
  const getWateringNeedsDisplay = (wateringNeeds) => {
    const needs = WATERING_NEEDS.find(n => n.value === wateringNeeds);
    return needs || { label: 'Unknown', color: COLORS.gray };
  };

  // Map light requirement to hours of sunlight for display
  const getLightHoursText = (lightRequirement) => {
    const v = (lightRequirement || '').toLowerCase();
    if (v === 'full-sun' || v === 'full sun') return '6–8h sunlight';
    if (v === 'partial-shade' || v === 'partial shade') return '3–6h sunlight';
    if (v === 'shade') return '<3h sunlight';
    return getLightRequirementDisplay(lightRequirement).label;
  };

  // Map watering needs to practical frequency
  const getWateringFrequencyText = (wateringNeeds) => {
    const v = (wateringNeeds || '').toLowerCase();
    if (v === 'low') return '1–2x/week';
    if (v === 'medium') return '2–4x/week';
    if (v === 'high') return 'daily';
    return getWateringNeedsDisplay(wateringNeeds).label;
  };

  // Format range helpers
  const rangeText = (min, max, suffix) => `${min}\u2013${max}${suffix}`; // en dash

  // Build Best Soil paragraph for a plant
  const getBestSoilText = (plant) => {
    const base = plant?.bestSoilType?.trim();
    const seed = plant?.bestSoilTypeSeedling?.trim();
    const mat = plant?.bestSoilTypeMature?.trim();
    // If a combined free-text is provided, use as-is
    if (base) return base;
    if (seed && mat) {
      if (seed.toLowerCase() === mat.toLowerCase()) return seed;
      // Paragraph-style sentences
      return `Seedling: ${seed}. Mature: ${mat}`;
    }
    if (seed) return `Seedling: ${seed}`;
    if (mat) return `Mature: ${mat}`;
    if (typeof plant?.getCombinedBestSoilType === 'function') {
      const combined = plant.getCombinedBestSoilType();
      if (combined) return combined;
    }
    return '';
  };

  // Render plant item
  const renderPlantItem = ({ item: plant }) => (
    <TouchableOpacity
      style={styles.plantCard}
      onPress={() => navigation.navigate('PlantDetails', { plantId: plant.id })}
    >
      <View style={styles.plantHeader}>
        {(() => {
          const imagePath = plant.getDisplayImagePath ? plant.getDisplayImagePath() : plant.imageUrl;
          if (!imagePath) return null;
          return (
            <Image source={{ uri: imagePath }} style={styles.thumbnail} resizeMode="cover" />
          );
        })()}
        <View style={styles.plantInfo}>
          <Text style={styles.plantName}>{plant.commonName}</Text>
          {plant.localName && (
            <Text style={styles.plantLocalName}>({plant.localName})</Text>
          )}
          <Text style={styles.plantScientific}>{plant.scientificName}</Text>
        </View>
        <View style={styles.plantActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('EditPlant', { plantId: plant.id })}
          >
            <Icon name="pencil" size={20} color={COLORS.adminPrimary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => deletePlant(plant.id)}
          >
            <Icon name="delete" size={20} color={COLORS.error} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.plantDetails}>
        {/* Category badge removed per request */}

        <View style={styles.requirementsRow}>
          <View style={styles.requirement}>
            <Text style={styles.requirementIcon}>
              {getLightRequirementDisplay(plant.lightRequirement).icon}
            </Text>
            <Text style={styles.requirementText}>
              {getLightHoursText(plant.lightRequirement)}
            </Text>
          </View>
          
          <View style={styles.requirement}>
            <Icon name="water" size={16} color={getWateringNeedsDisplay(plant.wateringNeeds).color} />
            <Text style={styles.requirementText}>
              {getWateringFrequencyText(plant.wateringNeeds)}
            </Text>
          </View>
        </View>

        {/* Single row: Temperature, Humidity, Soil Moisture */}
        <View style={styles.requirementsRow}>
          <View style={[styles.requirement, { flex: 1 }] }>
            <Text style={styles.requirementText}>
              {`Temp: ${plant.idealTemperature.min}\u2013${plant.idealTemperature.max}°C  ·  `}
              {`Humidity: ${rangeText(plant?.idealHumidity?.min, plant?.idealHumidity?.max, '%')}  ·  `}
              {`Soil Moisture: ${rangeText(plant?.soilMoisture?.min, plant?.soilMoisture?.max, '%')}`}
            </Text>
          </View>
        </View>



        {/* Info container: Best Soil and Notes */}
        {(() => {
          const bestSoil = getBestSoilText(plant);
          const hasNotes = !!plant.keyNotesAndTips;
          if (!bestSoil && !hasNotes) return null;
          return (
            <View style={styles.infoContainer}>
              {bestSoil ? (
                <View style={{ marginBottom: hasNotes ? SIZES.base : 0 }}>
                  <Text style={styles.metricLabel}>Best Soil</Text>
                  <Text style={styles.plantNotes} numberOfLines={3}>{bestSoil}</Text>
                </View>
              ) : null}
              {hasNotes ? (
                <View>
                  <Text style={styles.metricLabel}>Notes</Text>
                  <Text style={styles.plantNotes} numberOfLines={3}>{plant.keyNotesAndTips}</Text>
                </View>
              ) : null}
            </View>
          );
        })()}
      </View>
    </TouchableOpacity>
  );

  // Render category filter
  const renderCategoryFilter = () => (
    <FlatList
      horizontal
      showsHorizontalScrollIndicator={false}
      data={['All', ...PLANT_CATEGORIES]}
      keyExtractor={(item) => item}
      renderItem={({ item }) => (
        <TouchableOpacity
          style={[
            styles.categoryFilter,
            selectedCategory === item && styles.categoryFilterActive
          ]}
          onPress={() => setSelectedCategory(item)}
        >
          <Text style={[
            styles.categoryFilterText,
            selectedCategory === item && styles.categoryFilterTextActive
          ]}>
            {item}
          </Text>
        </TouchableOpacity>
      )}
      contentContainerStyle={styles.categoryFilters}
    />
  );

  // Render soil type filter
  const renderSoilTypeFilter = () => (
    <View style={styles.soilTypeContainer}>
      <Text style={styles.filterLabel}>Soil Type:</Text>
      <View style={styles.soilTypeFilterRow}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={['All', ...soilTypes]}
          keyExtractor={(item) => item}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.soilTypeFilter,
                selectedSoilType === item && styles.soilTypeFilterActive
              ]}
              onPress={() => setSelectedSoilType(item)}
            >
              <Text style={[
                styles.soilTypeFilterText,
                selectedSoilType === item && styles.soilTypeFilterTextActive
              ]}>
                {item}
              </Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.soilTypeFilters}
        />
        {selectedSoilType !== 'All' && (
          <TouchableOpacity
            style={styles.soilInfoButton}
            onPress={() => {
              setSelectedSoilForModal(selectedSoilType);
              setShowSoilModal(true);
            }}
          >
            <Icon name="information" size={20} color={COLORS.adminPrimary} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.adminPrimary} />
          <Text style={styles.loadingText}>Loading plants...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />
      
      {/* Header */}
      <LinearGradient
        colors={[COLORS.adminPrimary, '#81C784']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-left" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Plants Management</Text>
            <Text style={styles.headerSubtitle}>
              {filteredPlants.length} of {plants.length} plants
            </Text>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('AddPlant')}
          >
            <Icon name="plus" size={24} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Search and Filters */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Icon name="magnify" size={20} color={COLORS.gray} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search plants..."
            placeholderTextColor={COLORS.gray}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              style={styles.clearButton}
            >
              <Icon name="close" size={20} color={COLORS.gray} />
            </TouchableOpacity>
          )}
        </View>
        

      </View>

      {/* Filters removed per request */}

      {/* Plants List */}
      <FlatList
        data={filteredPlants}
        keyExtractor={(item) => item.id}
        renderItem={renderPlantItem}
        contentContainerStyle={styles.plantsList}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <Icon name="sprout" size={64} color={COLORS.gray} />
            <Text style={styles.emptyTitle}>No plants found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery || selectedCategory !== 'All'
                ? 'Try adjusting your search or filters'
                : 'Add your first plant to get started'
              }
            </Text>
            {!searchQuery && selectedCategory === 'All' && (
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => navigation.navigate('AddPlant')}
              >
                <Icon name="plus" size={20} color={COLORS.white} />
                <Text style={styles.emptyButtonText}>Add Plant</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      />

      {/* Soil Type Modal */}
      <SoilTypeModal
        visible={showSoilModal}
        onClose={() => setShowSoilModal(false)}
        soilType={selectedSoilForModal}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerGradient: {
    paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight / 2 : 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SIZES.padding,
    marginTop: 0,
  },
  backButton: {
    padding: SIZES.base,
  },
  headerContent: {
    flex: 1,
    marginLeft: SIZES.padding,
  },
  headerTitle: {
    ...FONTS.h1,
    color: COLORS.white,
    fontSize: 24,
    fontWeight: '800',
  },
  headerSubtitle: {
    ...FONTS.body3,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 4,
  },
  addButton: {
    padding: SIZES.base,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: SIZES.radius,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SIZES.padding,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radius,
    paddingHorizontal: SIZES.padding,
    height: 44,
  },
  searchIcon: {
    marginRight: SIZES.base,
  },
  searchInput: {
    flex: 1,
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  clearButton: {
    padding: SIZES.base / 2,
  },
  sortButton: {
    padding: SIZES.padding,
    marginLeft: SIZES.base,
  },
  categoryFilters: {
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.base,
  },
  categoryFilter: {
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.base,
    marginRight: SIZES.base,
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radius,
  },
  categoryFilterActive: {
    backgroundColor: COLORS.adminPrimary,
  },
  categoryFilterText: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 12,
  },
  categoryFilterTextActive: {
    color: COLORS.white,
    fontWeight: '600',
  },
  plantsList: {
    padding: SIZES.padding,
  },
  plantCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    marginBottom: SIZES.padding,
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  plantHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.base,
  },
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: SIZES.radius,
    marginRight: SIZES.padding,
    backgroundColor: COLORS.lightGray,
  },
  plantInfo: {
    flex: 1,
  },
  plantName: {
    ...FONTS.h3,
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  plantLocalName: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 2,
  },
  plantScientific: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 2,
  },
  plantActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: SIZES.base,
    marginLeft: SIZES.base / 2,
  },
  deleteButton: {
    backgroundColor: COLORS.lightError,
    borderRadius: SIZES.radius / 2,
  },
  plantDetails: {
    marginTop: SIZES.base,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.adminPrimary,
    paddingHorizontal: SIZES.base,
    paddingVertical: SIZES.base / 2,
    borderRadius: SIZES.radius / 2,
    marginBottom: SIZES.base,
  },
  categoryText: {
    ...FONTS.body3,
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '600',
  },
  requirementsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SIZES.base,
  },
  requirement: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  requirementIcon: {
    fontSize: 14,
    marginRight: SIZES.base / 2,
  },
  requirementText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 10,
  },
  plantNotes: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
  infoContainer: {
    marginTop: SIZES.base,
    paddingTop: SIZES.base,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  metricLabel: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...FONTS.body2,
    color: COLORS.textSecondary,
    marginTop: SIZES.padding,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SIZES.padding * 3,
  },
  emptyTitle: {
    ...FONTS.h2,
    color: COLORS.textPrimary,
    marginTop: SIZES.padding,
  },
  emptySubtitle: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SIZES.base,
    marginHorizontal: SIZES.padding,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.adminPrimary,
    paddingHorizontal: SIZES.padding * 1.5,
    paddingVertical: SIZES.padding,
    borderRadius: SIZES.radius,
    marginTop: SIZES.padding * 1.5,
  },
  emptyButtonText: {
    ...FONTS.body2,
    color: COLORS.white,
    marginLeft: SIZES.base,
    fontWeight: '600',
  },
  // Soil Type Filter Styles
  soilTypeContainer: {
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.base,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filterLabel: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: SIZES.base,
  },
  soilTypeFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  soilTypeFilters: {
    paddingRight: SIZES.padding,
  },
  soilTypeFilter: {
    backgroundColor: COLORS.lightGray,
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.base,
    borderRadius: SIZES.radius,
    marginRight: SIZES.base,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  soilTypeFilterActive: {
    backgroundColor: COLORS.adminPrimary,
    borderColor: COLORS.adminPrimary,
  },
  soilTypeFilterText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  soilTypeFilterTextActive: {
    color: COLORS.white,
    fontWeight: '600',
  },
  soilInfoButton: {
    padding: SIZES.base,
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.adminPrimary,
    marginLeft: SIZES.base,
  },
});

export default PlantsScreen;
