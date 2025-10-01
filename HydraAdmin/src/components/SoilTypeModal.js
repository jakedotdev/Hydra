import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Image,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS } from '../constants/theme';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { firestore } from '../config/firebase';

const SoilTypeModal = ({ visible, onClose, soilType }) => {
  const [soilData, setSoilData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible && soilType) {
      fetchSoilTypeData();
    }
  }, [visible, soilType]);

  const fetchSoilTypeData = async () => {
    try {
      setLoading(true);
      const soilTypesRef = collection(firestore, 'soilTypes');
      const q = query(soilTypesRef, where('name', '==', soilType));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const doc = querySnapshot.docs[0];
        const data = doc.data();
        setSoilData(data);
      } else {
        setSoilData(null);
      }
    } catch (error) {
      console.error('[HYDRA-ADMIN] Error fetching soil type data:', error);
      setSoilData(null);
    } finally {
      setLoading(false);
    }
  };

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{soilType}</Text>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Icon name="close" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={COLORS.adminPrimary} />
              <Text style={styles.loadingText}>Loading soil type data...</Text>
            </View>
          ) : soilData ? (
            <>
              {/* Soil Image Placeholder */}
              <View style={styles.imageContainer}>
                <View style={styles.imagePlaceholder}>
                  <Icon name="earth" size={48} color={COLORS.adminPrimary} />
                  <Text style={styles.imagePlaceholderText}>
                    {soilType} Soil Type
                  </Text>
                </View>
              </View>

              {/* Description */}
              {soilData.description && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Icon name="text" size={20} color={COLORS.adminPrimary} />
                    <Text style={styles.sectionTitle}>Description</Text>
                  </View>
                  <Text style={styles.sectionContent}>{soilData.description}</Text>
                </View>
              )}

              {/* Key Features */}
              {soilData.keyFeatures && soilData.keyFeatures.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Icon name="information" size={20} color={COLORS.adminPrimary} />
                    <Text style={styles.sectionTitle}>Key Features</Text>
                  </View>
                  <Text style={styles.sectionContent}>
                    {Array.isArray(soilData.keyFeatures) 
                      ? soilData.keyFeatures.join(', ')
                      : soilData.keyFeatures}
                  </Text>
                </View>
              )}

              {/* Uses */}
              {soilData.uses && soilData.uses.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Icon name="tools" size={20} color={COLORS.success} />
                    <Text style={styles.sectionTitle}>Uses</Text>
                  </View>
                  <Text style={styles.sectionContent}>
                    {Array.isArray(soilData.uses) 
                      ? soilData.uses.join(', ')
                      : soilData.uses}
                  </Text>
                </View>
              )}

              {/* Limitations */}
              {soilData.limitations && soilData.limitations.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Icon name="alert" size={20} color={COLORS.warning} />
                    <Text style={styles.sectionTitle}>Limitations</Text>
                  </View>
                  <Text style={styles.sectionContent}>
                    {Array.isArray(soilData.limitations) 
                      ? soilData.limitations.join(', ')
                      : soilData.limitations}
                  </Text>
                </View>
              )}

              {/* Plants / Crops Suited */}
              {soilData.plantsAndCrops && soilData.plantsAndCrops.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Icon name="leaf" size={20} color={COLORS.success} />
                    <Text style={styles.sectionTitle}>Suitable Plants & Crops</Text>
                  </View>
                  <Text style={styles.sectionContent}>
                    {Array.isArray(soilData.plantsAndCrops) 
                      ? soilData.plantsAndCrops.join(', ')
                      : soilData.plantsAndCrops}
                  </Text>
                </View>
              )}

              {/* Physical Properties */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Icon name="layers" size={20} color={COLORS.info} />
                  <Text style={styles.sectionTitle}>Physical Properties</Text>
                </View>
                <View style={styles.propertyRow}>
                  <Text style={styles.propertyLabel}>Texture:</Text>
                  <Text style={styles.propertyValue}>{soilData.texture || 'N/A'}</Text>
                </View>
                <View style={styles.propertyRow}>
                  <Text style={styles.propertyLabel}>Drainage:</Text>
                  <Text style={styles.propertyValue}>{soilData.drainage || 'N/A'}</Text>
                </View>
                <View style={styles.propertyRow}>
                  <Text style={styles.propertyLabel}>pH Range:</Text>
                  <Text style={styles.propertyValue}>
                    {soilData.phRange ? `${soilData.phRange.min} - ${soilData.phRange.max}` : 'N/A'}
                  </Text>
                </View>
              </View>

              <View style={styles.bottomPadding} />
            </>
          ) : (
            <View style={styles.noDataContainer}>
              <Icon name="alert-circle" size={48} color={COLORS.gray} />
              <Text style={styles.noDataTitle}>No Data Available</Text>
              <Text style={styles.noDataText}>
                Soil type information for "{soilType}" is not available in the database.
              </Text>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SIZES.padding,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  headerTitle: {
    ...FONTS.h2,
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '600',
  },
  closeButton: {
    padding: SIZES.base,
  },
  content: {
    flex: 1,
    padding: SIZES.padding,
  },
  imageContainer: {
    marginBottom: SIZES.padding * 1.5,
  },
  imagePlaceholder: {
    height: 200,
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radius,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  imagePlaceholderText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    marginTop: SIZES.base,
    fontSize: 12,
  },
  section: {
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.padding,
  },
  sectionTitle: {
    ...FONTS.h3,
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: SIZES.base,
  },
  sectionContent: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  linkContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightGray,
    padding: SIZES.padding,
    borderRadius: SIZES.radius / 2,
  },
  linkText: {
    ...FONTS.body3,
    color: COLORS.adminPrimary,
    fontSize: 12,
    flex: 1,
    marginRight: SIZES.base,
  },
  bottomPadding: {
    height: SIZES.padding * 2,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SIZES.padding * 3,
  },
  loadingText: {
    ...FONTS.body2,
    color: COLORS.textSecondary,
    marginTop: SIZES.padding,
  },
  noDataContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SIZES.padding * 3,
  },
  noDataTitle: {
    ...FONTS.h2,
    color: COLORS.textPrimary,
    marginTop: SIZES.padding,
  },
  noDataText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SIZES.base,
    marginHorizontal: SIZES.padding,
  },
  propertyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SIZES.base / 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  propertyLabel: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  propertyValue: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default SoilTypeModal;
