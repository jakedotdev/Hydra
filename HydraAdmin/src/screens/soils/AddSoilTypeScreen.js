import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS } from '../../constants/theme';
import LinearGradient from 'react-native-linear-gradient';
import { collection, addDoc } from 'firebase/firestore';
import { firestore } from '../../config/firebase';
import SoilType, {
  SOIL_TEXTURES,
  DRAINAGE_LEVELS,
  AERATION_LEVELS,
  ORGANIC_MATTER_LEVELS,
} from '../../models/SoilType';
import { useAuth } from '../../context/AdminAuthContext';
import ImageUploadService from '../../services/ImageUploadService';

const AddSoilTypeScreen = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [soilData, setSoilData] = useState({
    name: '',
    description: '',
    keyFeatures: '',
    uses: '',
    limitations: '',
    plantsAndCrops: '',
    texture: 'loam',
    drainage: 'good',
    waterRetention: 'medium',
    aeration: 'good',
    phRange: { min: 6.0, max: 7.5 },
    organicMatter: 'medium',
    fertility: 'Medium',
    imageUrl: '',
    localImagePath: '',
    descriptionLinks: '',
    sampleImages: '',
    tags: '',
  });

  const updateSoilData = (field, value) => {
    setSoilData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: null }));
  };

  const updateNestedRange = (field, key, value) => {
    setSoilData(prev => ({
      ...prev,
      [field]: { ...prev[field], [key]: value },
    }));
  };

  const pickImage = async () => {
    try {
      const asset = await ImageUploadService.pickImage();
      // Save locally for offline
      const localPath = await ImageUploadService.saveImageLocally(asset.uri, asset.name);
      updateSoilData('localImagePath', localPath);
      // Keep remote/uri as imageUrl fallback
      if (!soilData.imageUrl) updateSoilData('imageUrl', asset.uri);
    } catch (e) {
      if (e?.message !== 'User cancelled' && e?.message !== 'User cancelled image selection') {
        Alert.alert('Image Error', e.message || 'Failed to pick image');
      }
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!soilData.name.trim()) newErrors.name = 'Name is required';
    if (!soilData.description || soilData.description.trim().length < 10) newErrors.description = 'Description must be at least 10 characters';
    if (soilData.phRange.min >= soilData.phRange.max) newErrors.phRange = 'pH min must be less than max';
    if (soilData.phRange.min < 0 || soilData.phRange.max > 14) newErrors.phRange = 'pH must be between 0 and 14';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const saveSoilType = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fix the errors before saving.');
      return;
    }

    try {
      setLoading(true);

      const soil = new SoilType({
        name: soilData.name.trim(),
        description: soilData.description.trim(),
        keyFeatures: soilData.keyFeatures.split(',').map(s => s.trim()).filter(Boolean),
        uses: soilData.uses.split(',').map(s => s.trim()).filter(Boolean),
        limitations: soilData.limitations.split(',').map(s => s.trim()).filter(Boolean),
        plantsAndCrops: soilData.plantsAndCrops.split(',').map(s => s.trim()).filter(Boolean),
        texture: soilData.texture, // 'clay' | 'sandy' | 'silt' | 'loam' | 'rocky'
        drainage: soilData.drainage, // 'poor' | 'medium' | 'good' | 'excellent'
        waterRetention: soilData.waterRetention,
        aeration: soilData.aeration,
        phRange: soilData.phRange,
        organicMatter: soilData.organicMatter, // 'low' | 'medium' | 'high'
        fertility: soilData.fertility,
        imageUrl: soilData.imageUrl,
        localImagePath: soilData.localImagePath,
        descriptionLinks: soilData.descriptionLinks.split(',').map(s => s.trim()).filter(Boolean),
        sampleImages: soilData.sampleImages.split(',').map(s => s.trim()).filter(Boolean),
        tags: soilData.tags.split(',').map(s => s.trim()).filter(Boolean),
        createdBy: user?.uid || '',
        updatedBy: user?.uid || '',
      });

      // Use model's validation for additional checks
      const validation = soil.validate();
      if (!validation.isValid) {
        Alert.alert('Validation Error', validation.errors.join('\n'));
        return;
      }

      const ref = collection(firestore, 'soilTypes');
      await addDoc(ref, soil.toFirestore());

      Alert.alert('Success', 'Soil type added successfully!', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      console.error('[HYDRA-ADMIN] Error saving soil type:', error);
      Alert.alert('Error', 'Failed to save soil type. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderPicker = (title, value, options, onSelect, error = null) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{title}</Text>
      <TouchableOpacity
        style={[styles.pickerButton, error && styles.inputError]}
        onPress={() => {
          Alert.alert(
            title,
            'Select an option',
            options.map(option => ({
              text: option.label,
              onPress: () => onSelect(option.value)
            })).concat([{ text: 'Cancel', style: 'cancel' }])
          );
        }}
      >
        <Text style={[styles.pickerText, !value && styles.placeholderText]}>
          {options.find(o => o.value === value)?.label || `Select ${title.toLowerCase()}`}
        </Text>
        <Icon name="chevron-down" size={20} color={COLORS.gray} />
      </TouchableOpacity>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );

  const renderRangeInput = (title, range, onMinChange, onMaxChange, unit = '', error = null) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{title}</Text>
      <View style={styles.rangeContainer}>
        <View style={styles.rangeInput}>
          <TextInput
            style={[styles.input, styles.rangeInputField, error && styles.inputError]}
            placeholder="Min"
            placeholderTextColor={COLORS.gray}
            value={range.min.toString()}
            onChangeText={(text) => onMinChange(parseFloat(text) || 0)}
            keyboardType="numeric"
          />
          <Text style={styles.rangeUnit}>{unit}</Text>
        </View>
        <Text style={styles.rangeSeparator}>to</Text>
        <View style={styles.rangeInput}>
          <TextInput
            style={[styles.input, styles.rangeInputField, error && styles.inputError]}
            placeholder="Max"
            placeholderTextColor={COLORS.gray}
            value={range.max.toString()}
            onChangeText={(text) => onMaxChange(parseFloat(text) || 0)}
            keyboardType="numeric"
          />
          <Text style={styles.rangeUnit}>{unit}</Text>
        </View>
      </View>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );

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
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Add Soil Type</Text>
            <Text style={styles.headerSubtitle}>Enter soil characteristics</Text>
          </View>
          <TouchableOpacity
            style={[styles.saveButton, loading && styles.saveButtonDisabled]}
            onPress={saveSoilType}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.white} size="small" />
            ) : (
              <Icon name="check" size={24} color={COLORS.white} />
            )}
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView style={styles.keyboardAvoid} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Basic Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Basic Information</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Name *</Text>
              <TextInput
                style={[styles.input, errors.name && styles.inputError]}
                placeholder="e.g., Loam"
                placeholderTextColor={COLORS.gray}
                value={soilData.name}
                onChangeText={(text) => updateSoilData('name', text)}
              />
              {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Description *</Text>
              <TextInput
                style={[styles.input, styles.textArea, errors.description && styles.inputError]}
                placeholder="Describe the soil type..."
                placeholderTextColor={COLORS.gray}
                value={soilData.description}
                onChangeText={(text) => updateSoilData('description', text)}
                multiline
                numberOfLines={4}
              />
              {errors.description && <Text style={styles.errorText}>{errors.description}</Text>}
            </View>
          </View>

          {/* Physical/Chemical Properties */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Properties</Text>

            {renderPicker('Texture', soilData.texture, SOIL_TEXTURES, (v) => updateSoilData('texture', v))}
            {renderPicker('Drainage', soilData.drainage, DRAINAGE_LEVELS, (v) => updateSoilData('drainage', v))}
            {renderPicker('Aeration', soilData.aeration, AERATION_LEVELS, (v) => updateSoilData('aeration', v))}
            {renderPicker('Organic Matter', soilData.organicMatter, ORGANIC_MATTER_LEVELS, (v) => updateSoilData('organicMatter', v))}

            {renderRangeInput(
              'Soil pH',
              soilData.phRange,
              (value) => updateNestedRange('phRange', 'min', value),
              (value) => updateNestedRange('phRange', 'max', value),
              '',
              errors.phRange
            )}
          </View>

          {/* Lists */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Key Lists</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Key Features (comma separated)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Rich in nutrients, Good drainage"
                placeholderTextColor={COLORS.gray}
                value={soilData.keyFeatures}
                onChangeText={(text) => updateSoilData('keyFeatures', text)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Uses (comma separated)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Vegetables, Fruits"
                placeholderTextColor={COLORS.gray}
                value={soilData.uses}
                onChangeText={(text) => updateSoilData('uses', text)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Limitations (comma separated)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Poor in arid regions"
                placeholderTextColor={COLORS.gray}
                value={soilData.limitations}
                onChangeText={(text) => updateSoilData('limitations', text)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Suitable Plants/Crops (comma separated)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Tomato, Corn, Lettuce"
                placeholderTextColor={COLORS.gray}
                value={soilData.plantsAndCrops}
                onChangeText={(text) => updateSoilData('plantsAndCrops', text)}
              />
            </View>
          </View>

          {/* Media & Tags */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Media & Tags</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Image URL</Text>
              <TextInput
                style={styles.input}
                placeholder="https://example.com/soil.jpg"
                placeholderTextColor={COLORS.gray}
                value={soilData.imageUrl}
                onChangeText={(text) => updateSoilData('imageUrl', text)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Or Pick Image</Text>
              <View style={styles.imageRow}>
                <TouchableOpacity style={styles.pickButton} onPress={pickImage}>
                  <Icon name="image-plus" size={18} color={COLORS.white} />
                  <Text style={styles.pickButtonText}>Pick Image</Text>
                </TouchableOpacity>
                {(soilData.localImagePath || soilData.imageUrl) ? (
                  <Image
                    source={{ uri: soilData.localImagePath || soilData.imageUrl }}
                    style={styles.preview}
                  />
                ) : null}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Reference Links (comma separated)</Text>
              <TextInput
                style={styles.input}
                placeholder="https://..., https://..."
                placeholderTextColor={COLORS.gray}
                value={soilData.descriptionLinks}
                onChangeText={(text) => updateSoilData('descriptionLinks', text)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Sample Image URLs (comma separated)</Text>
              <TextInput
                style={styles.input}
                placeholder="https://..., https://..."
                placeholderTextColor={COLORS.gray}
                value={soilData.sampleImages}
                onChangeText={(text) => updateSoilData('sampleImages', text)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Tags</Text>
              <TextInput
                style={styles.input}
                placeholder="Separate with commas"
                placeholderTextColor={COLORS.gray}
                value={soilData.tags}
                onChangeText={(text) => updateSoilData('tags', text)}
              />
            </View>
          </View>

          <View style={styles.bottomPadding} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  headerGradient: { paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight / 2 : 0 },
  header: { flexDirection: 'row', alignItems: 'center', padding: SIZES.padding },
  backButton: { padding: SIZES.base },
  headerContent: { flex: 1, marginLeft: SIZES.padding },
  headerTitle: { ...FONTS.h1, color: COLORS.white, fontSize: 24, fontWeight: '800' },
  headerSubtitle: { ...FONTS.body3, color: 'rgba(255, 255, 255, 0.85)', marginTop: 4 },
  saveButton: { padding: SIZES.base, backgroundColor: 'rgba(255, 255, 255, 0.2)', borderRadius: SIZES.radius },
  saveButtonDisabled: { opacity: 0.5 },
  keyboardAvoid: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { padding: SIZES.padding },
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
  sectionTitle: { ...FONTS.h3, color: COLORS.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: SIZES.padding },
  inputGroup: { marginBottom: SIZES.padding },
  inputLabel: { ...FONTS.body3, color: COLORS.textPrimary, fontSize: 14, fontWeight: '600', marginBottom: SIZES.base },
  input: {
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radius,
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.padding,
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputError: { borderColor: COLORS.error, backgroundColor: COLORS.lightError },
  textArea: { height: 100, textAlignVertical: 'top' },
  pickerButton: {
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radius,
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.padding,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pickerText: { ...FONTS.body3, color: COLORS.textPrimary, fontSize: 14 },
  placeholderText: { color: COLORS.gray },
  rangeContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rangeInput: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  rangeInputField: { flex: 1, marginRight: SIZES.base / 2 },
  rangeUnit: { ...FONTS.body3, color: COLORS.textSecondary, fontSize: 12 },
  rangeSeparator: { ...FONTS.body3, color: COLORS.textSecondary, marginHorizontal: SIZES.base },
  imageRow: { flexDirection: 'row', alignItems: 'center' },
  pickButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.adminPrimary, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8 },
  pickButtonText: { color: COLORS.white, marginLeft: 8, fontWeight: '600' },
  preview: { width: 48, height: 48, borderRadius: 6, marginLeft: 12, backgroundColor: COLORS.lightGray },
  errorText: { ...FONTS.body3, color: COLORS.error, fontSize: 12, marginTop: SIZES.base / 2 },
  bottomPadding: { height: SIZES.padding * 2 },
});

export default AddSoilTypeScreen;

