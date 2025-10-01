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
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS } from '../../constants/theme';
import LinearGradient from 'react-native-linear-gradient';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import { firestore } from '../../config/firebase';
import SoilType, { SOIL_ORDERS, SUITABILITY_LEVELS } from '../../models/SoilType';

const SoilTypeDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { soilTypeId } = route.params;
  const [soilType, setSoilType] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSoilType();
  }, [soilTypeId]);

  const loadSoilType = async () => {
    try {
      setLoading(true);
      const soilTypeDoc = await getDoc(doc(firestore, 'soilTypes', soilTypeId));
      
      if (!soilTypeDoc.exists()) {
        Alert.alert('Error', 'Soil type not found', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
        return;
      }

      const soilTypeData = SoilType.fromFirestore(soilTypeDoc);
      setSoilType(soilTypeData);
    } catch (error) {
      console.error('[HYDRA-ADMIN] Error loading soil type:', error);
      Alert.alert('Error', 'Failed to load soil type details');
    } finally {
      setLoading(false);
    }
  };

  const deleteSoilType = async () => {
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
              Alert.alert('Success', 'Soil type deleted successfully', [
                { text: 'OK', onPress: () => navigation.goBack() }
              ]);
            } catch (error) {
              console.error('[HYDRA-ADMIN] Error deleting soil type:', error);
              Alert.alert('Error', 'Failed to delete soil type');
            }
          },
        },
      ]
    );
  };

  const getQualityScoreColor = (score) => {
    if (score >= 80) return COLORS.success;
    if (score >= 60) return COLORS.warning;
    return COLORS.error;
  };

  const getSuitabilityLevelDisplay = (level) => {
    const suitability = SUITABILITY_LEVELS.find(s => s.value === level);
    return suitability || { label: 'Unknown', color: COLORS.gray };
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
          <Text style={styles.loadingText}>Loading soil type details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!soilType) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />
        <View style={styles.errorContainer}>
          <Icon name="alert-circle" size={64} color={COLORS.error} />
          <Text style={styles.errorText}>Soil type not found</Text>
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
            <Text style={styles.headerTitle}>{soilType.name}</Text>
            <Text style={styles.headerSubtitle}>
              Quality Score: {soilType.getQualityScore()}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => navigation.navigate('EditSoilType', { soilTypeId: soilType.id })}
            >
              <Icon name="pencil" size={24} color={COLORS.white} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={deleteSoilType}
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
        {/* Quality Score Card */}
        <View style={styles.qualityCard}>
          <View style={styles.qualityHeader}>
            <Text style={styles.qualityTitle}>Soil Quality Assessment</Text>
            <View style={[styles.scoreCircle, { backgroundColor: getQualityScoreColor(soilType.getQualityScore()) }]}>
              <Text style={styles.scoreText}>{soilType.getQualityScore()}</Text>
            </View>
          </View>
          <Text style={styles.qualityDescription}>
            Based on physical and chemical properties, drainage, and suitability factors
          </Text>
        </View>

        {/* Basic Information */}
        {renderInfoCard('Basic Information', (
          <>
            {renderInfoRow('Description', soilType.description, 'information')}
            {renderInfoRow('Soil Order', SOIL_ORDERS.find(o => o.value === soilType.soilOrder)?.label, 'earth')}
            {renderInfoRow('Subgroup', soilType.subgroup, 'tag')}
            {renderInfoRow(
              'Suitability Level',
              getSuitabilityLevelDisplay(soilType.suitabilityLevel).label,
              'star'
            )}
          </>
        ))}

        {/* Physical Properties */}
        {renderInfoCard('Physical Properties', (
          <>
            {renderInfoRow('Texture', soilType.texture, 'texture')}
            {renderInfoRow('Structure', soilType.structure, 'grid')}
            {renderInfoRow('Drainage', soilType.drainage, 'water')}
            {renderInfoRow('Permeability', soilType.permeability, 'filter')}
            {renderInfoRow('Organic Matter', soilType.organicMatter, 'leaf')}
          </>
        ))}

        {/* Chemical Properties */}
        {renderInfoCard('Chemical Properties', (
          <>
            {renderRangeRow('pH Range', soilType.phRange, '', 'ph')}
            {renderInfoRow('Nitrogen Level', soilType.nitrogen, 'flask')}
            {renderInfoRow('Phosphorus Level', soilType.phosphorus, 'flask-outline')}
            {renderInfoRow('Potassium Level', soilType.potassium, 'test-tube')}
          </>
        ))}

        {/* Key Features */}
        {soilType.keyFeatures?.length > 0 && renderInfoCard('Key Features', (
          renderArrayRow('Features', soilType.keyFeatures, 'star-outline')
        ))}

        {/* Uses */}
        {soilType.uses?.length > 0 && renderInfoCard('Uses', (
          renderArrayRow('Applications', soilType.uses, 'hammer-wrench')
        ))}

        {/* Limitations */}
        {soilType.limitations?.length > 0 && renderInfoCard('Limitations', (
          renderArrayRow('Constraints', soilType.limitations, 'alert-outline')
        ))}

        {/* Management Practices */}
        {soilType.managementPractices?.length > 0 && renderInfoCard('Management Practices', (
          renderArrayRow('Recommended Practices', soilType.managementPractices, 'cog')
        ))}

        {/* Suitable Crops */}
        {soilType.plantsAndCrops?.length > 0 && renderInfoCard('Suitable Plants & Crops', (
          renderArrayRow('Compatible Crops', soilType.plantsAndCrops, 'sprout')
        ))}

        {/* Tags */}
        {soilType.tags?.length > 0 && renderInfoCard('Tags', (
          <View style={styles.tagContainer}>
            {soilType.tags.map((tag, index) => (
              <View key={index} style={styles.tag}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        ))}

        {/* Metadata */}
        {renderInfoCard('Metadata', (
          <>
            {renderInfoRow('Created', new Date(soilType.createdAt).toLocaleDateString(), 'calendar-plus')}
            {renderInfoRow('Last Updated', new Date(soilType.updatedAt).toLocaleDateString(), 'calendar-edit')}
            {renderInfoRow('Status', soilType.isActive ? 'Active' : 'Inactive', 'information')}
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
  qualityCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    marginBottom: SIZES.padding,
    elevation: 4,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  qualityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.base,
  },
  qualityTitle: {
    ...FONTS.h3,
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '600',
  },
  scoreCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreText: {
    ...FONTS.h3,
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  qualityDescription: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 16,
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

export default SoilTypeDetailsScreen;
