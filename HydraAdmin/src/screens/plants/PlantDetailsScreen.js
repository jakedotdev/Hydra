import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Alert,
  ActivityIndicator,
  Image,
  Linking,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS } from '../../constants/theme';
import LinearGradient from 'react-native-linear-gradient';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import { firestore } from '../../config/firebase';
import Plant, { LIGHT_REQUIREMENTS, WATERING_NEEDS } from '../../models/Plant';

const PlantDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { plantId } = route.params;
  const [plant, setPlant] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPlant();
  }, [plantId]);

  const loadPlant = async () => {
    try {
      setLoading(true);
      const plantDoc = await getDoc(doc(firestore, 'plants', plantId));
      
      if (!plantDoc.exists()) {
        Alert.alert('Error', 'Plant not found', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
        return;
      }

      const plantData = Plant.fromFirestore(plantDoc);
      setPlant(plantData);
    } catch (error) {
      console.error('[HYDRA-ADMIN] Error loading plant:', error);
      Alert.alert('Error', 'Failed to load plant details');
    } finally {
      setLoading(false);
    }
  };

  const deletePlant = async () => {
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
              Alert.alert('Success', 'Plant deleted successfully', [
                { text: 'OK', onPress: () => navigation.goBack() }
              ]);
            } catch (error) {
              console.error('[HYDRA-ADMIN] Error deleting plant:', error);
              Alert.alert('Error', 'Failed to delete plant');
            }
          },
        },
      ]
    );
  };

  const openLink = (url) => {
    if (url) {
      Linking.openURL(url).catch(() => {
        Alert.alert('Error', 'Could not open link');
      });
    }
  };

  const getLightRequirementDisplay = (lightRequirement) => {
    const requirement = LIGHT_REQUIREMENTS.find(r => r.value === lightRequirement);
    return requirement || { icon: '☀️', label: 'Unknown', description: '' };
  };

  const getWateringNeedsDisplay = (wateringNeeds) => {
    const needs = WATERING_NEEDS.find(n => n.value === wateringNeeds);
    return needs || { label: 'Unknown', color: COLORS.gray };
  };

  const renderInfoCard = (title, children) => (
    <View style={styles.infoCard}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );

  const renderInfoRow = (label, value, icon = null) => {
    if (!value) return null;
    
    return (
      <View style={styles.infoRow}>
        <View style={styles.infoLabel}>
          {icon && <Icon name={icon} size={16} color={COLORS.adminPrimary} style={styles.infoIcon} />}
          <Text style={styles.infoLabelText}>{label}</Text>
        </View>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    );
  };

  const renderRangeRow = (label, range, unit = '', icon = null) => {
    if (!range || range.min === undefined || range.max === undefined) return null;
    
    return renderInfoRow(
      label,
      `${range.min} - ${range.max}${unit}`,
      icon
    );
  };

  const renderArrayRow = (label, array, icon = null) => {
    if (!array || array.length === 0) return null;
    
    return (
      <View style={styles.infoRow}>
        <View style={styles.infoLabel}>
          {icon && <Icon name={icon} size={16} color={COLORS.adminPrimary} style={styles.infoIcon} />}
          <Text style={styles.infoLabelText}>{label}</Text>
        </View>
        <View style={styles.tagContainer}>
          {array.map((item, index) => (
            <View key={index} style={styles.tag}>
              <Text style={styles.tagText}>{item}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.adminPrimary} />
          <Text style={styles.loadingText}>Loading plant details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!plant) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />
        <View style={styles.errorContainer}>
          <Icon name="alert-circle" size={64} color={COLORS.error} />
          <Text style={styles.errorText}>Plant not found</Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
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
            style={styles.headerButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-left" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>{plant.commonName}</Text>
            {plant.localName && (
              <Text style={styles.headerSubtitle}>({plant.localName})</Text>
            )}
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => navigation.navigate('EditPlant', { plantId: plant.id })}
            >
              <Icon name="pencil" size={24} color={COLORS.white} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={deletePlant}
            >
              <Icon name="delete" size={24} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Plant Image */}
        {(() => {
          const imagePath = plant.getDisplayImagePath ? plant.getDisplayImagePath() : plant.imageUrl;
          if (!imagePath) return null;
          return (
            <View style={styles.imageContainer}>
              <Image
                source={{ uri: imagePath }}
                style={styles.plantImage}
                resizeMode="cover"
              />
            </View>
          );
        })()}

        {/* Basic Information */}
        {renderInfoCard('Basic Information', (
          <>
            {renderInfoRow('Scientific Name', plant.scientificName, 'flask')}
            {renderInfoRow('Category', plant.category, 'tag')}
            {renderInfoRow('Planting Method', plant.plantingMethod, 'seed')}
            {renderInfoRow('Maturity Time', plant.maturityTime, 'clock')}
            {renderInfoRow('Spacing', plant.spacing, 'ruler')}
            {renderInfoRow('Growth Habit', plant.growthHabit, 'tree')}
          </>
        ))}

        {/* Environmental Requirements */}
        {renderInfoCard('Environmental Requirements', (
          <>
            {renderRangeRow('Temperature', plant.idealTemperature, '°C', 'thermometer')}
            {renderRangeRow('Humidity', plant.idealHumidity, '% RH', 'water-percent')}
            {renderRangeRow('Soil Moisture', plant.soilMoisture, '% VWC', 'water')}
            {renderRangeRow('Soil pH', plant.soilPH, '', 'ph')}
            {renderInfoRow(
              'Light Requirement',
              `${getLightRequirementDisplay(plant.lightRequirement).label} ${getLightRequirementDisplay(plant.lightRequirement).icon}`,
              'white-balance-sunny'
            )}
            {renderInfoRow(
              'Watering Needs',
              getWateringNeedsDisplay(plant.wateringNeeds).label,
              'watering-can'
            )}
          </>
        ))}

        {/* Soil Information */}
        {(plant.bestSoilType || plant.bestSoilTypeSeedling || plant.bestSoilTypeMature) && renderInfoCard('Soil Requirements', (
          <>
            {plant.bestSoilTypeSeedling ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabelText}>Seedling</Text>
                <Text style={styles.soilDescription}>{plant.bestSoilTypeSeedling}</Text>
              </View>
            ) : null}
            {plant.bestSoilTypeMature ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabelText}>Mature</Text>
                <Text style={styles.soilDescription}>{plant.bestSoilTypeMature}</Text>
              </View>
            ) : null}
            {!plant.bestSoilTypeSeedling && !plant.bestSoilTypeMature && plant.bestSoilType ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabelText}>Best Soil Type</Text>
                <Text style={styles.soilDescription}>{plant.bestSoilType}</Text>
              </View>
            ) : null}
          </>
        ))}

        {/* Growing Tips */}
        {plant.keyNotesAndTips && renderInfoCard('Growing Tips', (
          <Text style={styles.notesText}>{plant.keyNotesAndTips}</Text>
        ))}

        {/* Harvest Information */}
        {(plant.harvestPeriod || plant.expectedYield) && renderInfoCard('Harvest Information', (
          <>
            {renderInfoRow('Harvest Period', plant.harvestPeriod, 'calendar')}
            {renderInfoRow('Expected Yield', plant.expectedYield, 'scale')}
          </>
        ))}

        {/* Plant Care */}
        {(plant.commonPests?.length > 0 || plant.commonDiseases?.length > 0) && renderInfoCard('Plant Care', (
          <>
            {renderArrayRow('Common Pests', plant.commonPests, 'bug')}
            {renderArrayRow('Common Diseases', plant.commonDiseases, 'medical-bag')}
          </>
        ))}

        {/* Companion Plants */}
        {plant.companionPlants?.length > 0 && renderInfoCard('Companion Plants', (
          renderArrayRow('Good Companions', plant.companionPlants, 'leaf')
        ))}

        {/* Tags */}
        {plant.tags?.length > 0 && renderInfoCard('Tags', (
          <View style={styles.tagContainer}>
            {plant.tags.map((tag, index) => (
              <View key={index} style={styles.tag}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        ))}

        {/* Links */}
        {plant.descriptionLinks?.length > 0 && renderInfoCard('Reference Links', (
          <>
            {plant.descriptionLinks.map((link, index) => (
              <TouchableOpacity
                key={index}
                style={styles.linkButton}
                onPress={() => openLink(link)}
              >
                <Icon name="link" size={16} color={COLORS.adminPrimary} />
                <Text style={styles.linkText} numberOfLines={1}>
                  {link}
                </Text>
                <Icon name="external-link" size={16} color={COLORS.gray} />
              </TouchableOpacity>
            ))}
          </>
        ))}

        {/* Metadata */}
        {renderInfoCard('Metadata', (
          <>
            {renderInfoRow('Created', new Date(plant.createdAt).toLocaleDateString(), 'calendar-plus')}
            {renderInfoRow('Last Updated', new Date(plant.updatedAt).toLocaleDateString(), 'calendar-edit')}
            {renderInfoRow('Status', plant.isActive ? 'Active' : 'Inactive', 'information')}
          </>
        ))}

        <View style={styles.bottomPadding} />
      </ScrollView>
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
  },
  headerButton: {
    padding: SIZES.base,
  },
  headerContent: {
    flex: 1,
    marginHorizontal: SIZES.padding,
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
    fontStyle: 'italic',
  },
  headerActions: {
    flexDirection: 'row',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SIZES.padding,
  },
  imageContainer: {
    marginBottom: SIZES.padding,
    borderRadius: SIZES.radius,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  plantImage: {
    width: '100%',
    height: 200,
  },
  infoCard: {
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
  cardTitle: {
    ...FONTS.h3,
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: SIZES.padding,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: SIZES.base,
  },
  infoRow: {
    marginBottom: SIZES.base,
  },
  infoLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.base / 2,
  },
  infoIcon: {
    marginRight: SIZES.base,
  },
  infoLabelText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  infoValue: {
    ...FONTS.body2,
    color: COLORS.textPrimary,
    fontSize: 16,
  },
  soilDescription: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: SIZES.base / 2,
  },
  notesText: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 14,
    lineHeight: 20,
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: SIZES.base / 2,
  },
  tag: {
    backgroundColor: COLORS.adminPrimary,
    paddingHorizontal: SIZES.base,
    paddingVertical: SIZES.base / 2,
    borderRadius: SIZES.radius / 2,
    marginRight: SIZES.base,
    marginBottom: SIZES.base / 2,
  },
  tagText: {
    ...FONTS.body3,
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '600',
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightGray,
    padding: SIZES.base,
    borderRadius: SIZES.radius / 2,
    marginBottom: SIZES.base / 2,
  },
  linkText: {
    ...FONTS.body3,
    color: COLORS.adminPrimary,
    fontSize: 12,
    flex: 1,
    marginHorizontal: SIZES.base,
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.padding,
  },
  errorText: {
    ...FONTS.h2,
    color: COLORS.error,
    marginTop: SIZES.padding,
    marginBottom: SIZES.padding * 2,
  },
  backButton: {
    backgroundColor: COLORS.adminPrimary,
    paddingHorizontal: SIZES.padding * 1.5,
    paddingVertical: SIZES.padding,
    borderRadius: SIZES.radius,
  },
  backButtonText: {
    ...FONTS.body3,
    color: COLORS.white,
    fontWeight: '600',
  },
  bottomPadding: {
    height: SIZES.padding * 2,
  },
});

export default PlantDetailsScreen;
