import React, { useState, useEffect } from 'react';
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
  PermissionsAndroid,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS } from '../../constants/theme';
import LinearGradient from 'react-native-linear-gradient';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { firestore } from '../../config/firebase';
import Plant, { 
  PLANT_CATEGORIES, 
  PLANTING_METHODS, 
  LIGHT_REQUIREMENTS, 
  WATERING_NEEDS,
  GROWTH_HABITS 
} from '../../models/Plant';
import { useAuth } from '../../context/AdminAuthContext';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';

const EditPlantScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { plantId } = route.params;
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [originalPlant, setOriginalPlant] = useState(null);
  const MAX_IMAGE_SIZE_BYTES = 1_500_000; // ~1.5 MB

  // Plant data state
  const [plantData, setPlantData] = useState({
    commonName: '',
    localName: '',
    scientificName: '',
    category: '',
    idealTemperature: { min: 21, max: 27, unit: 'C' },
    idealHumidity: { min: 50, max: 70, unit: 'RH' },
    soilMoisture: { min: 60, max: 80, unit: 'VWC' },
    bestSoilType: '',
    bestSoilTypeSeedling: '',
    bestSoilTypeMature: '',
    soilPH: { min: 6.0, max: 6.8 },
    keyNotesAndTips: '',
    plantingMethod: 'seedling',
    maturityTime: '',
    spacing: '',
    wateringNeeds: 'medium',
    lightRequirement: 'full-sun',
    fertilizer: {
      type: '',
      frequency: '',
      notes: ''
    },
    growthHabit: '',
    harvestPeriod: '',
    expectedYield: '',
    commonPests: '',
    commonDiseases: '',
    companionPlants: '',
    imageUrl: '',
    imageBase64: '',
    tags: ''
  });

  // Load plant data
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

      const plant = Plant.fromFirestore(plantDoc);
      setOriginalPlant(plant);
      
      // Convert plant data for form
      setPlantData({
        commonName: plant.commonName || '',
        localName: plant.localName || '',
        scientificName: plant.scientificName || '',
        category: plant.category || '',
        idealTemperature: plant.idealTemperature || { min: 21, max: 27, unit: 'C' },
        idealHumidity: plant.idealHumidity || { min: 50, max: 70, unit: 'RH' },
        soilMoisture: plant.soilMoisture || { min: 60, max: 80, unit: 'VWC' },
        bestSoilType: plant.bestSoilType || '',
        bestSoilTypeSeedling: plant.bestSoilTypeSeedling || '',
        bestSoilTypeMature: plant.bestSoilTypeMature || '',
        soilPH: plant.soilPH || { min: 6.0, max: 6.8 },
        keyNotesAndTips: plant.keyNotesAndTips || '',
        plantingMethod: plant.plantingMethod || 'seedling',
        maturityTime: plant.maturityTime || '',
        spacing: plant.spacing || '',
        wateringNeeds: plant.wateringNeeds || 'medium',
        lightRequirement: plant.lightRequirement || 'full-sun',
        fertilizer: plant.fertilizer || { type: '', frequency: '', notes: '' },
        growthHabit: plant.growthHabit || '',
        harvestPeriod: plant.harvestPeriod || '',
        expectedYield: plant.expectedYield || '',
        commonPests: (plant.commonPests || []).join(', '),
        commonDiseases: (plant.commonDiseases || []).join(', '),
        companionPlants: (plant.companionPlants || []).join(', '),
        imageUrl: plant.imageUrl || '',
        imageBase64: plant.imageBase64 || '',
        tags: (plant.tags || []).join(', ')
      });

    } catch (error) {
      console.error('[HYDRA-ADMIN] Error loading plant:', error);
      Alert.alert('Error', 'Failed to load plant data', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Helpers for image size
  const getAssetSizeBytes = (asset) => {
    if (asset?.fileSize && Number.isFinite(asset.fileSize)) return asset.fileSize;
    if (asset?.base64) return Math.ceil(asset.base64.length * 0.75);
    return 0;
  };

  // Persist image-only updates
  const persistImage = async (imageUrl, imageBase64) => {
    await updateDoc(doc(firestore, 'plants', plantId), {
      imageUrl: imageUrl || '',
      imageBase64: imageBase64 || '',
      updatedAt: new Date().toISOString(),
    });
  };

  // Gallery
  const proceedGalleryPick = async () => {
    try {
      const result = await launchImageLibrary({ mediaType: 'photo', includeBase64: true, quality: 0.8 });
      if (result.didCancel) return;
      const asset = result.assets?.[0];
      if (!asset) {
        Alert.alert('Image Issue', 'No image was returned. Please try again.');
        return;
      }
      const size = getAssetSizeBytes(asset);
      if (size > 0 && size > MAX_IMAGE_SIZE_BYTES) {
        Alert.alert('Image Too Large', 'Please use a photo under 1.5 MB. Try reducing quality or cropping.');
        return;
      }
      if (!asset?.base64 && asset?.uri) {
        await persistImage(asset.uri, '');
        setPlantData(prev => ({ ...prev, imageUrl: asset.uri, imageBase64: '' }));
        Alert.alert('Success', 'Image saved for this plant.');
        return;
      }
      if (!asset?.base64 && !asset?.uri) {
        Alert.alert('Image Issue', 'We could not load this image. Please try another.');
        return;
      }
      const contentType = asset.type || 'image/jpeg';
      const dataUrl = `data:${contentType};base64,${asset.base64}`;
      await persistImage(dataUrl, asset.base64);
      setPlantData(prev => ({ ...prev, imageUrl: dataUrl, imageBase64: asset.base64 }));
      Alert.alert('Success', 'Image saved for this plant.');
    } catch (e) {
      console.error('[HYDRA-ADMIN] Plant image gallery error:', e);
      Alert.alert('Image Issue', 'We couldn\'t load this image. Please try another or reduce its size.');
    }
  };

  const handlePickImage = () => {
    Alert.alert(
      'Before you pick a photo',
      'Photos over 1.5 MB may not upload. Continue to gallery?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Continue', onPress: () => { proceedGalleryPick(); } },
      ]
    );
  };

  // Camera
  const proceedCameraCapture = async () => {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'Hydra Admin needs access to your camera to take a plant photo',
            buttonPositive: 'OK',
            buttonNegative: 'Cancel',
          }
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          Alert.alert('Permission Required', 'Camera permission was denied');
          return;
        }
      }
      const result = await launchCamera({ mediaType: 'photo', includeBase64: true, quality: 0.8, saveToPhotos: false });
      if (result.didCancel) return;
      const asset = result.assets?.[0];
      if (!asset) {
        Alert.alert('Camera Issue', 'No photo was captured. Please try again.');
        return;
      }
      const size = getAssetSizeBytes(asset);
      if (size > 0 && size > MAX_IMAGE_SIZE_BYTES) {
        Alert.alert('Image Too Large', 'Please use a photo under 1.5 MB. Try reducing quality or cropping.');
        return;
      }
      if (!asset?.base64 && asset?.uri) {
        await persistImage(asset.uri, '');
        setPlantData(prev => ({ ...prev, imageUrl: asset.uri, imageBase64: '' }));
        Alert.alert('Success', 'Photo saved for this plant.');
        return;
      }
      if (!asset?.base64 && !asset?.uri) {
        Alert.alert('Camera Issue', 'We could not access this photo. Please try again.');
        return;
      }
      const contentType = asset.type || 'image/jpeg';
      const dataUrl = `data:${contentType};base64,${asset.base64}`;
      await persistImage(dataUrl, asset.base64);
      setPlantData(prev => ({ ...prev, imageUrl: dataUrl, imageBase64: asset.base64 }));
      Alert.alert('Success', 'Photo saved for this plant.');
    } catch (e) {
      console.error('[HYDRA-ADMIN] Plant camera error:', e);
      Alert.alert('Camera Issue', 'We couldn\'t take a photo this time. Please try again.');
    }
  };

  const handleTakePhoto = () => {
    Alert.alert(
      'Before you start',
      'Photos over 1.5 MB may not upload. Continue to camera?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Continue', onPress: () => { proceedCameraCapture(); } },
      ]
    );
  };

  const handleRemoveImage = async () => {
    try {
      await persistImage('', '');
      setPlantData(prev => ({ ...prev, imageUrl: '', imageBase64: '' }));
      Alert.alert('Removed', 'Image removed for this plant.');
    } catch (e) {
      console.error('[HYDRA-ADMIN] Remove plant image error:', e);
      Alert.alert('Error', e?.message || 'Failed to remove image');
    }
  };

  // Update plant data
  const updatePlantData = (field, value) => {
    setPlantData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: null
      }));
    }
  };

  // Update nested object data
  const updateNestedData = (parentField, childField, value) => {
    setPlantData(prev => ({
      ...prev,
      [parentField]: {
        ...prev[parentField],
        [childField]: value
      }
    }));
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};

    if (!plantData.commonName.trim()) {
      newErrors.commonName = 'Common name is required';
    }

    if (!plantData.category) {
      newErrors.category = 'Category is required';
    }

    if (plantData.idealTemperature.min >= plantData.idealTemperature.max) {
      newErrors.idealTemperature = 'Temperature minimum must be less than maximum';
    }

    if (plantData.idealHumidity.min >= plantData.idealHumidity.max) {
      newErrors.idealHumidity = 'Humidity minimum must be less than maximum';
    }

    if (plantData.soilMoisture.min >= plantData.soilMoisture.max) {
      newErrors.soilMoisture = 'Soil moisture minimum must be less than maximum';
    }

    if (plantData.soilPH.min >= plantData.soilPH.max) {
      newErrors.soilPH = 'Soil pH minimum must be less than maximum';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Save plant
  const savePlant = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fix the errors before saving.');
      return;
    }

    try {
      setSaving(true);

      // Create updated plant object
      const updatedPlant = new Plant({
        ...originalPlant,
        ...plantData,
        commonPests: plantData.commonPests.split(',').map(p => p.trim()).filter(p => p),
        commonDiseases: plantData.commonDiseases.split(',').map(d => d.trim()).filter(d => d),
        companionPlants: plantData.companionPlants.split(',').map(c => c.trim()).filter(c => c),
        tags: plantData.tags.split(',').map(t => t.trim()).filter(t => t),
        updatedBy: user?.uid || ''
      });

      // Update timestamp
      updatedPlant.touch(user?.uid || '');

      // Validate plant
      const validation = updatedPlant.validate();
      if (!validation.isValid) {
        Alert.alert('Validation Error', validation.errors.join('\n'));
        return;
      }

      // Update in Firestore
      const plantRef = doc(firestore, 'plants', plantId);
      await updateDoc(plantRef, updatedPlant.toFirestore());

      Alert.alert('Success', 'Plant updated successfully!', [
        {
          text: 'OK',
          onPress: () => navigation.goBack()
        }
      ]);

    } catch (error) {
      console.error('[HYDRA-ADMIN] Error updating plant:', error);
      Alert.alert('Error', 'Failed to update plant. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // Render picker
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
              text: typeof option === 'string' ? option : option.label,
              onPress: () => onSelect(typeof option === 'string' ? option : option.value)
            })).concat([{ text: 'Cancel', style: 'cancel' }])
          );
        }}
      >
        <Text style={[styles.pickerText, !value && styles.placeholderText]}>
          {value || `Select ${title.toLowerCase()}`}
        </Text>
        <Icon name="chevron-down" size={20} color={COLORS.gray} />
      </TouchableOpacity>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );

  // Render range input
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

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.adminPrimary} />
          <Text style={styles.loadingText}>Loading plant...</Text>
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
            <Text style={styles.headerTitle}>Edit Plant</Text>
            <Text style={styles.headerSubtitle}>{plantData.commonName}</Text>
          </View>
          <TouchableOpacity
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={savePlant}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={COLORS.white} size="small" />
            ) : (
              <Icon name="check" size={24} color={COLORS.white} />
            )}
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Top Image Preview */}
        <View style={styles.heroContainer}>
          {plantData.imageUrl ? (
            <Image source={{ uri: plantData.imageUrl }} style={styles.heroImage} resizeMode="cover" />
          ) : (
            <View style={[styles.heroImage, { backgroundColor: COLORS.lightGray, justifyContent: 'center', alignItems: 'center' }]}> 
              <Icon name="image-off" size={40} color={COLORS.gray} />
            </View>
          )}
          <View style={styles.heroActions}>
            <TouchableOpacity style={[styles.heroActionButton, { backgroundColor: COLORS.adminPrimary }]} onPress={handlePickImage} disabled={saving}>
              <Icon name="image" size={18} color={COLORS.white} />
              <Text style={styles.heroActionText}>Gallery</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.heroActionButton, { backgroundColor: '#4CAF50' }]} onPress={handleTakePhoto} disabled={saving}>
              <Icon name="camera" size={18} color={COLORS.white} />
              <Text style={styles.heroActionText}>Camera</Text>
            </TouchableOpacity>
            {plantData.imageUrl ? (
              <TouchableOpacity style={[styles.heroActionButton, { backgroundColor: COLORS.error }]} onPress={handleRemoveImage} disabled={saving}>
                <Icon name="delete" size={18} color={COLORS.white} />
                <Text style={styles.heroActionText}>Remove</Text>
              </TouchableOpacity>
            ) : null}
          </View>
          <Text style={styles.heroNote}>Max image size: 1.5 MB</Text>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Basic Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Basic Information</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Common Name *</Text>
              <TextInput
                style={[styles.input, errors.commonName && styles.inputError]}
                placeholder="e.g., Tomato"
                placeholderTextColor={COLORS.gray}
                value={plantData.commonName}
                onChangeText={(text) => updatePlantData('commonName', text)}
              />
              {errors.commonName && <Text style={styles.errorText}>{errors.commonName}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Local Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Kamatis"
                placeholderTextColor={COLORS.gray}
                value={plantData.localName}
                onChangeText={(text) => updatePlantData('localName', text)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Scientific Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Solanum lycopersicum"
                placeholderTextColor={COLORS.gray}
                value={plantData.scientificName}
                onChangeText={(text) => updatePlantData('scientificName', text)}
              />
            </View>

            {renderPicker(
              'Category *',
              plantData.category,
              PLANT_CATEGORIES,
              (value) => updatePlantData('category', value),
              errors.category
            )}
          </View>

          {/* Environmental Requirements */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Environmental Requirements</Text>
            
            {renderRangeInput(
              'Ideal Temperature',
              plantData.idealTemperature,
              (value) => updateNestedData('idealTemperature', 'min', value),
              (value) => updateNestedData('idealTemperature', 'max', value),
              '°C',
              errors.idealTemperature
            )}

            {renderRangeInput(
              'Ideal Humidity',
              plantData.idealHumidity,
              (value) => updateNestedData('idealHumidity', 'min', value),
              (value) => updateNestedData('idealHumidity', 'max', value),
              '% RH',
              errors.idealHumidity
            )}

            {renderRangeInput(
              'Soil Moisture',
              plantData.soilMoisture,
              (value) => updateNestedData('soilMoisture', 'min', value),
              (value) => updateNestedData('soilMoisture', 'max', value),
              '% VWC',
              errors.soilMoisture
            )}

            {renderRangeInput(
              'Soil pH',
              plantData.soilPH,
              (value) => updateNestedData('soilPH', 'min', value),
              (value) => updateNestedData('soilPH', 'max', value),
              '',
              errors.soilPH
            )}
          </View>

          {/* Growing Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Growing Information</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Best Soil Type (Seedling)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Fine, well-drained mix"
                placeholderTextColor={COLORS.gray}
                value={plantData.bestSoilTypeSeedling}
                onChangeText={(text) => updatePlantData('bestSoilTypeSeedling', text)}
                multiline
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Best Soil Type (Mature)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Sandy loam, rich in organic matter; pH 6.0–6.8"
                placeholderTextColor={COLORS.gray}
                value={plantData.bestSoilTypeMature}
                onChangeText={(text) => updatePlantData('bestSoilTypeMature', text)}
                multiline
              />
            </View>

            {renderPicker(
              'Planting Method',
              plantData.plantingMethod,
              PLANTING_METHODS,
              (value) => updatePlantData('plantingMethod', value)
            )}

            {renderPicker(
              'Light Requirement',
              plantData.lightRequirement,
              LIGHT_REQUIREMENTS,
              (value) => updatePlantData('lightRequirement', value)
            )}

            {renderPicker(
              'Watering Needs',
              plantData.wateringNeeds,
              WATERING_NEEDS,
              (value) => updatePlantData('wateringNeeds', value)
            )}

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Maturity Time</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., 60-90 days"
                placeholderTextColor={COLORS.gray}
                value={plantData.maturityTime}
                onChangeText={(text) => updatePlantData('maturityTime', text)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Spacing</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., 30cm apart"
                placeholderTextColor={COLORS.gray}
                value={plantData.spacing}
                onChangeText={(text) => updatePlantData('spacing', text)}
              />
            </View>

            {renderPicker(
              'Growth Habit',
              plantData.growthHabit,
              GROWTH_HABITS,
              (value) => updatePlantData('growthHabit', value)
            )}
          </View>

          {/* Additional Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Additional Information</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Key Notes & Tips</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Growing tips and important notes..."
                placeholderTextColor={COLORS.gray}
                value={plantData.keyNotesAndTips}
                onChangeText={(text) => updatePlantData('keyNotesAndTips', text)}
                multiline
                numberOfLines={4}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Harvest Period</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Summer to early fall"
                placeholderTextColor={COLORS.gray}
                value={plantData.harvestPeriod}
                onChangeText={(text) => updatePlantData('harvestPeriod', text)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Expected Yield</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., 2-3 kg per plant"
                placeholderTextColor={COLORS.gray}
                value={plantData.expectedYield}
                onChangeText={(text) => updatePlantData('expectedYield', text)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Common Pests</Text>
              <TextInput
                style={styles.input}
                placeholder="Separate with commas"
                placeholderTextColor={COLORS.gray}
                value={plantData.commonPests}
                onChangeText={(text) => updatePlantData('commonPests', text)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Common Diseases</Text>
              <TextInput
                style={styles.input}
                placeholder="Separate with commas"
                placeholderTextColor={COLORS.gray}
                value={plantData.commonDiseases}
                onChangeText={(text) => updatePlantData('commonDiseases', text)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Companion Plants</Text>
              <TextInput
                style={styles.input}
                placeholder="Separate with commas"
                placeholderTextColor={COLORS.gray}
                value={plantData.companionPlants}
                onChangeText={(text) => updatePlantData('companionPlants', text)}
              />
            </View>

            {/* Image is managed by hero actions above */}

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Tags</Text>
              <TextInput
                style={styles.input}
                placeholder="Separate with commas"
                placeholderTextColor={COLORS.gray}
                value={plantData.tags}
                onChangeText={(text) => updatePlantData('tags', text)}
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
  saveButton: {
    padding: SIZES.base,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: SIZES.radius,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SIZES.padding,
  },
  heroContainer: {
    paddingHorizontal: SIZES.padding,
    paddingTop: SIZES.padding,
    backgroundColor: COLORS.background,
  },
  heroImage: {
    width: '100%',
    height: 180,
    borderRadius: SIZES.radius,
  },
  heroActions: {
    position: 'absolute',
    right: SIZES.padding,
    bottom: SIZES.padding,
    flexDirection: 'row',
  },
  heroActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: SIZES.radius,
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.base,
    marginLeft: SIZES.base,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  heroActionText: {
    ...FONTS.body3,
    color: COLORS.white,
    marginLeft: 6,
    fontWeight: '600',
  },
  heroNote: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 6,
    marginLeft: 2,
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
  sectionTitle: {
    ...FONTS.h3,
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: SIZES.padding,
  },
  inputGroup: {
    marginBottom: SIZES.padding,
  },
  inputLabel: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: SIZES.base,
  },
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
  inputError: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.lightError,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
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
  pickerText: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  placeholderText: {
    color: COLORS.gray,
  },
  rangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rangeInput: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  rangeInputField: {
    flex: 1,
    marginRight: SIZES.base / 2,
  },
  rangeUnit: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  rangeSeparator: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    marginHorizontal: SIZES.base,
  },
  errorText: {
    ...FONTS.body3,
    color: COLORS.error,
    fontSize: 12,
    marginTop: SIZES.base / 2,
  },
  bottomPadding: {
    height: SIZES.padding * 2,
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
});

export default EditPlantScreen;
