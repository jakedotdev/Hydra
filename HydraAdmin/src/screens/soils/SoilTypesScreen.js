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
import { Swipeable } from 'react-native-gesture-handler';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS } from '../../constants/theme';
import LinearGradient from 'react-native-linear-gradient';
import { collection, getDocs, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { firestore } from '../../config/firebase';
import SoilType, { SOIL_ORDERS, SUITABILITY_LEVELS } from '../../models/SoilType';

const SoilTypesScreen = () => {
  const navigation = useNavigation();
  const [soilTypes, setSoilTypes] = useState([]);
  const [filteredSoilTypes, setFilteredSoilTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('name');

  // Load soil types from Firestore
  const loadSoilTypes = async () => {
    try {
      setLoading(true);
      const soilTypesRef = collection(firestore, 'soilTypes');
      const q = query(soilTypesRef, orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      
      const soilTypesData = [];
      querySnapshot.forEach((doc) => {
        const soilType = SoilType.fromFirestore(doc);
        soilTypesData.push(soilType);
      });

      setSoilTypes(soilTypesData);
      setFilteredSoilTypes(soilTypesData);
    } catch (error) {
      console.error('[HYDRA-ADMIN] Error loading soil types:', error);
      Alert.alert('Error', 'Failed to load soil types. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Swipe right actions (Delete)
  const renderRightActions = (soilTypeId) => (
    <TouchableOpacity
      style={styles.swipeDelete}
      onPress={() => deleteSoilType(soilTypeId)}
      activeOpacity={0.8}
    >
      <Icon name="delete" size={22} color={COLORS.white} />
      <Text style={styles.swipeDeleteText}>Delete</Text>
    </TouchableOpacity>
  );

  // Refresh soil types
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadSoilTypes();
    setRefreshing(false);
  }, []);

  // Load soil types when screen focuses
  useFocusEffect(
    useCallback(() => {
      loadSoilTypes();
    }, [])
  );

  // Filter and search soil types
  useEffect(() => {
    let filtered = soilTypes;

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(soilType => 
        soilType.name.toLowerCase().includes(query) ||
        soilType.description.toLowerCase().includes(query) ||
        (soilType.keyFeatures && soilType.keyFeatures.some(feature => feature.toLowerCase().includes(query))) ||
        (soilType.uses && soilType.uses.some(use => use.toLowerCase().includes(query))) ||
        (soilType.tags && soilType.tags.some(tag => tag.toLowerCase().includes(query)))
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'created':
          return new Date(b.createdAt) - new Date(a.createdAt);
        default:
          return 0;
      }
    });

    setFilteredSoilTypes(filtered);
  }, [soilTypes, searchQuery, sortBy]);

  // Delete soil type
  const deleteSoilType = async (soilTypeId) => {
    Alert.alert(
      'Delete Soil Type',
      'Are you sure you want to delete this soil type? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(firestore, 'soilTypes', soilTypeId));
              await loadSoilTypes();
              Alert.alert('Success', 'Soil type deleted successfully');
            } catch (error) {
              console.error('[HYDRA-ADMIN] Error deleting soil type:', error);
              Alert.alert('Error', 'Failed to delete soil type. Please try again.');
            }
          },
        },
      ]
    );
  };

  // Get quality score color
  const getQualityScoreColor = (score) => {
    if (score >= 80) return COLORS.success;
    if (score >= 60) return COLORS.warning;
    return COLORS.error;
  };

  // Render soil type item
  const renderSoilTypeItem = ({ item: soilType }) => {
    const essentialData = soilType.getEssentialData ? soilType.getEssentialData() : soilType;
    const displayImagePath = soilType.getDisplayImagePath ? soilType.getDisplayImagePath() : null;

    return (
      <Swipeable renderRightActions={() => renderRightActions(soilType.id)} overshootRight={false}>
        <TouchableOpacity
          style={styles.soilCard}
          onPress={() => navigation.navigate('SoilTypeDetails', { soilTypeId: soilType.id })}
          activeOpacity={0.9}
        >
          <View style={styles.soilHeader}>
            {displayImagePath && (
              <View style={styles.soilImageContainer}>
                <Image source={{ uri: displayImagePath }} style={styles.soilImage} resizeMode="cover" />
              </View>
            )}

            <View style={styles.soilInfo}>
              <Text style={styles.soilName}>{essentialData.name}</Text>
              <Text style={styles.soilDescription} numberOfLines={2}>
                {essentialData.description}
              </Text>

              <View style={styles.compactPropertiesRow}>
                <View style={styles.compactProperty}>
                  <Icon name="texture" size={12} color={COLORS.adminPrimary} />
                  <Text style={styles.compactPropertyText}>{essentialData.texture}</Text>
                </View>
                <View style={styles.compactProperty}>
                  <Icon name="water" size={12} color={COLORS.adminPrimary} />
                  <Text style={styles.compactPropertyText}>{essentialData.drainage}</Text>
                </View>
                <View style={styles.compactProperty}>
                  <Icon name="ph" size={12} color={COLORS.adminPrimary} />
                  <Text style={styles.compactPropertyText}>pH {essentialData.phRange}</Text>
                </View>
              </View>

              {essentialData.diagnostics && essentialData.diagnostics.length > 0 && (
                <View style={styles.compactFeaturesContainer}>
                  <Text style={styles.compactFeaturesText} numberOfLines={1}>
                    <Icon name="stethoscope" size={12} color={COLORS.adminPrimary} />{' '}
                    {essentialData.diagnostics.join(' • ')}
                  </Text>
                </View>
              )}

              {essentialData.uses && essentialData.uses.length > 0 && (
                <View style={styles.compactFeaturesContainer}>
                  <Text style={styles.compactFeaturesText} numberOfLines={1}>
                    <Icon name="wrench" size={12} color={COLORS.adminPrimary} />{' '}
                    {essentialData.uses.join(' • ')}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.soilActions}>
              <View style={[styles.scoreCircle, { backgroundColor: getQualityScoreColor(essentialData.qualityScore) }]}>
                <Text style={styles.scoreText}>{essentialData.qualityScore}</Text>
              </View>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => navigation.navigate('EditSoilType', { soilTypeId: soilType.id })}
              >
                <Icon name="pencil" size={18} color={COLORS.adminPrimary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.deleteButton]}
                onPress={() => deleteSoilType(soilType.id)}
              >
                <Icon name="delete" size={18} color={COLORS.error} />
              </TouchableOpacity>
            </View>
          </View>

          {essentialData.keyFeatures && essentialData.keyFeatures.length > 0 && (
            <View style={styles.compactFeaturesContainer}>
              <Text style={styles.compactFeaturesText} numberOfLines={1}>
                <Icon name="star-outline" size={12} color={COLORS.adminPrimary} />{' '}
                {essentialData.keyFeatures.join(' • ')}
              </Text>
            </View>
          )}

          {essentialData.plantsAndCrops && essentialData.plantsAndCrops.length > 0 && (
            <View style={styles.compactCropsContainer}>
              <View style={styles.compactCropTags}>
                {essentialData.plantsAndCrops.map((crop, index) => (
                  <View key={index} style={styles.compactCropTag}>
                    <Text style={styles.compactCropTagText}>{crop}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </TouchableOpacity>
      </Swipeable>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.adminPrimary} />
          <Text style={styles.loadingText}>Loading soil types...</Text>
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
            <Text style={styles.headerTitle}>Soil Management</Text>
            <Text style={styles.headerSubtitle}>
              {filteredSoilTypes.length} of {soilTypes.length} soil types
            </Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.addButton, { marginRight: SIZES.base }]}
              onPress={() => navigation.navigate('CSVUpload')}
            >
              <Icon name="upload" size={20} color={COLORS.white} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => navigation.navigate('AddSoilType')}
            >
              <Icon name="plus" size={24} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      {/* Search and Filters */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Icon name="magnify" size={20} color={COLORS.gray} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search soil types..."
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
        
        <TouchableOpacity
          style={styles.sortButton}
          onPress={() => {
            Alert.alert(
              'Sort By',
              'Choose sorting option',
              [
                { text: 'Name', onPress: () => setSortBy('name') },
                { text: 'Date Created', onPress: () => setSortBy('created') },
                { text: 'Cancel', style: 'cancel' }
              ]
            );
          }}
        >
          <Icon name="sort" size={20} color={COLORS.adminPrimary} />
        </TouchableOpacity>
      </View>

      {/* Soil Types List */}
      <FlatList
        data={filteredSoilTypes}
        keyExtractor={(item) => item.id}
        renderItem={renderSoilTypeItem}
        contentContainerStyle={styles.soilTypesList}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <Icon name="earth" size={64} color={COLORS.gray} />
            <Text style={styles.emptyTitle}>No soil types found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery
                ? 'Try adjusting your search query'
                : 'Add your first soil type to get started'
              }
            </Text>
            {!searchQuery && (
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => navigation.navigate('AddSoilType')}
              >
                <Icon name="plus" size={20} color={COLORS.white} />
                <Text style={styles.emptyButtonText}>Add Soil Type</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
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
  headerActions: { flexDirection: 'row', alignItems: 'center' },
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
  soilTypesList: {
    padding: SIZES.padding,
  },
  soilCard: {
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
  soilHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SIZES.base,
  },
  soilImageContainer: {
    width: 60,
    height: 60,
    borderRadius: SIZES.radius,
    overflow: 'hidden',
    marginRight: SIZES.padding,
    backgroundColor: COLORS.lightGray,
  },
  soilImage: {
    width: '100%',
    height: '100%',
  },
  soilInfo: {
    flex: 1,
  },
  soilName: {
    ...FONTS.h3,
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  soilDescription: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
    lineHeight: 16,
  },
  soilActions: {
    flexDirection: 'column',
    alignItems: 'center',
  },
  swipeDelete: {
    backgroundColor: COLORS.error,
    justifyContent: 'center',
    alignItems: 'center',
    width: 96,
    marginVertical: SIZES.padding,
    borderRadius: SIZES.radius,
    paddingVertical: SIZES.padding,
  },
  swipeDeleteText: {
    ...FONTS.body3,
    color: COLORS.white,
    fontSize: 12,
    marginTop: 4,
    fontWeight: '700',
  },
  actionButton: {
    padding: SIZES.base / 2,
    marginTop: SIZES.base / 2,
  },
  deleteButton: {
    backgroundColor: COLORS.lightError,
    borderRadius: SIZES.radius / 2,
  },
  compactPropertiesRow: {
    flexDirection: 'row',
    marginTop: SIZES.base / 2,
    flexWrap: 'wrap',
  },
  compactProperty: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: SIZES.padding,
    marginBottom: SIZES.base / 2,
  },
  compactPropertyText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 10,
    marginLeft: SIZES.base / 2,
  },
  compactFeaturesContainer: {
    marginTop: SIZES.base / 2,
    paddingTop: SIZES.base / 2,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  compactFeaturesText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 11,
    lineHeight: 14,
  },
  compactCropsContainer: {
    marginTop: SIZES.base / 2,
  },
  compactCropTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  compactCropTag: {
    backgroundColor: COLORS.adminPrimary,
    paddingHorizontal: SIZES.base / 2,
    paddingVertical: 2,
    borderRadius: SIZES.radius / 4,
    marginRight: SIZES.base / 2,
    marginBottom: SIZES.base / 2,
  },
  compactCropTagText: {
    ...FONTS.body3,
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '500',
  },
  soilDetails: {
    marginTop: SIZES.base,
  },
  qualityScore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SIZES.base,
  },
  qualityLabel: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  scoreCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreText: {
    ...FONTS.body3,
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  propertiesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SIZES.base,
  },
  property: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  propertyText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 10,
    marginLeft: SIZES.base / 2,
  },
  featuresContainer: {
    marginBottom: SIZES.base,
  },
  featuresLabel: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600',
    marginBottom: SIZES.base / 2,
  },
  featuresText: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 12,
    lineHeight: 16,
  },
  cropsContainer: {
    marginTop: SIZES.base,
  },
  cropsLabel: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600',
    marginBottom: SIZES.base / 2,
  },
  cropTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cropTag: {
    backgroundColor: COLORS.adminPrimary,
    paddingHorizontal: SIZES.base / 2,
    paddingVertical: SIZES.base / 4,
    borderRadius: SIZES.radius / 3,
    marginRight: SIZES.base / 2,
    marginBottom: SIZES.base / 2,
  },
  cropTagText: {
    ...FONTS.body3,
    color: COLORS.white,
    fontSize: 8,
    fontWeight: '600',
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
    ...FONTS.body3,
    color: COLORS.white,
    marginLeft: SIZES.base,
    fontWeight: '600',
  },
});

export default SoilTypesScreen;
