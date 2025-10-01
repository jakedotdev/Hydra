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
  TextInput,
  ActivityIndicator,
  Image,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS } from '../../constants/theme';
import LinearGradient from 'react-native-linear-gradient';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { firestore } from '../../config/firebase';
import SoilType, { SUITABILITY_LEVELS } from '../../models/SoilType';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { getStorage, ref as storageRef, uploadString, getDownloadURL } from 'firebase/storage';

const EditSoilTypeScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { soilTypeId } = route.params;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const MAX_IMAGE_SIZE_BYTES = 1_500_000; // ~1.5 MB

  // Compute asset size in bytes using fileSize or estimated from base64 length
  const getAssetSizeBytes = (asset) => {
    if (asset?.fileSize && Number.isFinite(asset.fileSize)) return asset.fileSize;
    if (asset?.base64) {
      // Base64 size approx = (len * 3/4)
      return Math.ceil(asset.base64.length * 0.75);
    }
    return 0;
  };

  // Basic Information
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [subgroup, setSubgroup] = useState('');

  // Physical Properties
  const [texture, setTexture] = useState('');
  const [structure, setStructure] = useState('');
  const [drainage, setDrainage] = useState('');
  const [permeability, setPermeability] = useState('');
  const [organicMatter, setOrganicMatter] = useState('');

  // Chemical Properties
  const [phMin, setPhMin] = useState('');
  const [phMax, setPhMax] = useState('');
  const [nitrogen, setNitrogen] = useState('');
  const [phosphorus, setPhosphorus] = useState('');
  const [potassium, setPotassium] = useState('');

  // Features and Uses
  const [keyFeatures, setKeyFeatures] = useState('');
  const [uses, setUses] = useState('');
  const [limitations, setLimitations] = useState('');
  const [managementPractices, setManagementPractices] = useState('');

  // Crop Suitability
  const [plantsAndCrops, setPlantsAndCrops] = useState('');
  const [suitabilityLevel, setSuitabilityLevel] = useState('');

  // Additional Information
  const [tags, setTags] = useState('');
  // Image
  const [imageUrl, setImageUrl] = useState('');
  const [imageBase64, setImageBase64] = useState('');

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
      
      // Populate form fields
      setName(soilTypeData.name || '');
      setDescription(soilTypeData.description || '');
      setSubgroup(soilTypeData.subgroup || '');
      
      // Physical Properties
      setTexture(soilTypeData.texture || '');
      setStructure(soilTypeData.structure || '');
      setDrainage(soilTypeData.drainage || '');
      setPermeability(soilTypeData.permeability || '');
      setOrganicMatter(soilTypeData.organicMatter || '');

      // Chemical Properties
      setPhMin(soilTypeData.phRange?.min?.toString() || '');
      setPhMax(soilTypeData.phRange?.max?.toString() || '');
      setNitrogen(soilTypeData.nitrogen || '');
      setPhosphorus(soilTypeData.phosphorus || '');
      setPotassium(soilTypeData.potassium || '');

      // Features and Uses
      setKeyFeatures(soilTypeData.keyFeatures?.join(', ') || '');
      setUses(soilTypeData.uses?.join(', ') || '');
      setLimitations(soilTypeData.limitations?.join(', ') || '');
      setManagementPractices(soilTypeData.managementPractices?.join(', ') || '');

      // Crop Suitability
      setPlantsAndCrops(soilTypeData.plantsAndCrops?.join(', ') || '');
      setSuitabilityLevel(soilTypeData.suitabilityLevel || '');

      // Additional Information
      setTags(soilTypeData.tags?.join(', ') || '');
      setImageUrl(soilTypeData.imageUrl || '');
      setImageBase64(soilTypeData.imageBase64 || '');

    } catch (error) {
      console.error('[HYDRA-ADMIN] Error loading soil type:', error);
      Alert.alert('Error', 'Failed to load soil type details');
    } finally {
      setLoading(false);
    }
  };

  // Camera capture flow (called after user confirmation)
  const proceedCameraCapture = async () => {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'Hydra Admin needs access to your camera to take a soil image',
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
      const size = getAssetSizeBytes(asset);
      if (size > MAX_IMAGE_SIZE_BYTES) {
        Alert.alert('Image Too Large', 'Please use a photo under 1.5 MB. Try reducing quality or cropping.');
        return;
      }
      if (!asset?.base64 && asset?.uri) {
        setImageBase64('');
        setImageUrl(asset.uri);
        await updateDoc(doc(firestore, 'soilTypes', soilTypeId), {
          imageBase64: '',
          imageUrl: asset.uri,
          updatedAt: new Date().toISOString(),
        });
        Alert.alert('Success', 'Photo saved for this soil type.');
        return;
      }
      const contentType = asset.type || 'image/jpeg';
      const dataUrl = `data:${contentType};base64,${asset.base64}`;
      setImageBase64(asset.base64);
      setImageUrl(dataUrl);
      await updateDoc(doc(firestore, 'soilTypes', soilTypeId), {
        imageBase64: asset.base64,
        imageUrl: dataUrl,
        updatedAt: new Date().toISOString(),
      });
      Alert.alert('Success', 'Photo saved for this soil type.');
    } catch (e) {
      console.error('[HYDRA-ADMIN] Camera capture error:', e);
      Alert.alert('Camera Issue', 'We couldn\'t take a photo this time. Please try again.');
    }
  };

  const handleTakePhoto = async () => {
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
      setImageBase64('');
      setImageUrl('');
      await updateDoc(doc(firestore, 'soilTypes', soilTypeId), {
        imageBase64: '',
        imageUrl: '',
        updatedAt: new Date().toISOString(),
      });
      Alert.alert('Removed', 'Image removed for this soil type.');
    } catch (e) {
      console.error('[HYDRA-ADMIN] Remove image error:', e);
      Alert.alert('Error', e?.message || 'Failed to remove image');
    }
  };

  const proceedGalleryPick = async () => {
    try {
      const result = await launchImageLibrary({ mediaType: 'photo', includeBase64: true, quality: 0.8 });
      if (result.didCancel) return;
      const asset = result.assets?.[0];
      const size = getAssetSizeBytes(asset);
      if (size > MAX_IMAGE_SIZE_BYTES) {
        Alert.alert('Image Too Large', 'Please use a photo under 1.5 MB. Try reducing quality or cropping.');
        return;
      }
      if (!asset?.base64 && asset?.uri) {
        // Fallback: use uri for preview and persist imageUrl only
        setImageBase64('');
        setImageUrl(asset.uri);
        await updateDoc(doc(firestore, 'soilTypes', soilTypeId), {
          imageBase64: '',
          imageUrl: asset.uri,
          updatedAt: new Date().toISOString(),
        });
        Alert.alert('Success', 'Image saved for this soil type.');
        return;
      }
      // Match ProfileScreen logic: store base64 directly in Firestore and preview via data URL
      const contentType = asset.type || 'image/jpeg';
      const dataUrl = `data:${contentType};base64,${asset.base64}`;
      setImageBase64(asset.base64);
      setImageUrl(dataUrl); // preview immediately
      // Immediately persist image without running full form validation
      await updateDoc(doc(firestore, 'soilTypes', soilTypeId), {
        imageBase64: asset.base64,
        imageUrl: dataUrl,
        updatedAt: new Date().toISOString(),
      });
      Alert.alert('Success', 'Image saved for this soil type.');
    } catch (e) {
      console.error('[HYDRA-ADMIN] Image upload error:', e);
      Alert.alert('Image Issue', 'We couldn\'t load this image. Please try another or reduce its size.');
    }
  };

  const handlePickImage = async () => {
    Alert.alert(
      'Before you pick a photo',
      'Photos over 1.5 MB may not upload. Continue to gallery?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Continue', onPress: () => { proceedGalleryPick(); } },
      ]
    );
  };

  const validateForm = () => {
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Soil type name is required');
      return false;
    }

    if (!description.trim()) {
      Alert.alert('Validation Error', 'Description is required');
      return false;
    }


    if (!texture.trim()) {
      Alert.alert('Validation Error', 'Texture is required');
      return false;
    }

    if (!drainage.trim()) {
      Alert.alert('Validation Error', 'Drainage is required');
      return false;
    }

    if (phMin && phMax) {
      const minPh = parseFloat(phMin);
      const maxPh = parseFloat(phMax);
      if (isNaN(minPh) || isNaN(maxPh) || minPh >= maxPh || minPh < 0 || maxPh > 14) {
        Alert.alert('Validation Error', 'Please enter valid pH range (0-14, min < max)');
        return false;
      }
    }

    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setSaving(true);

      const soilTypeData = {
        name: name.trim(),
        description: description.trim(),
        subgroup: subgroup.trim(),
        
        // Physical Properties
        texture: texture.trim(),
        structure: structure.trim(),
        drainage: drainage.trim(),
        permeability: permeability.trim(),
        organicMatter: organicMatter.trim(),

        // Chemical Properties
        phRange: phMin && phMax ? {
          min: parseFloat(phMin),
          max: parseFloat(phMax)
        } : { min: 6.0, max: 7.5 },
        nitrogen: nitrogen.trim(),
        phosphorus: phosphorus.trim(),
        potassium: potassium.trim(),

        // Features and Uses
        keyFeatures: keyFeatures.trim() ? keyFeatures.split(',').map(f => f.trim()).filter(f => f) : [],
        uses: uses.trim() ? uses.split(',').map(u => u.trim()).filter(u => u) : [],
        limitations: limitations.trim() ? limitations.split(',').map(l => l.trim()).filter(l => l) : [],
        managementPractices: managementPractices.trim() ? managementPractices.split(',').map(m => m.trim()).filter(m => m) : [],

        // Crop Suitability
        plantsAndCrops: plantsAndCrops.trim() ? plantsAndCrops.split(',').map(p => p.trim()).filter(p => p) : [],
        suitabilityLevel: suitabilityLevel || 'moderate',

        // Additional Information
        tags: tags.trim() ? tags.split(',').map(t => t.trim()).filter(t => t) : [],

        // Metadata
        updatedAt: new Date().toISOString(),
        isActive: true,
        imageUrl: imageUrl || '',
        imageBase64: imageBase64 || '',
      };

      // Validate using SoilType model
      const soilType = new SoilType({ ...soilTypeData, id: soilTypeId });
      const validation = soilType.validate();
      
      if (!validation.isValid) {
        Alert.alert('Validation Error', validation.errors.join('\n'));
        return;
      }

      // Update in Firestore
      await updateDoc(doc(firestore, 'soilTypes', soilTypeId), soilType.toFirestore());

      Alert.alert(
        'Success',
        'Soil type updated successfully!',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('[HYDRA-ADMIN] Error updating soil type:', error);
      Alert.alert('Error', 'Failed to update soil type. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const renderInput = (label, value, onChangeText, placeholder, multiline = false, keyboardType = 'default') => (
    <View style={styles.inputContainer}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.multilineInput]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.gray}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
        keyboardType={keyboardType}
      />
    </View>
  );

  const renderPicker = (label, value, onValueChange, options, placeholder) => (
    <View style={styles.inputContainer}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TouchableOpacity
        style={styles.pickerButton}
        onPress={() => {
          Alert.alert(
            label,
            'Select an option',
            [
              ...options.map(option => ({
                text: option.label,
                onPress: () => onValueChange(option.value)
              })),
              { text: 'Cancel', style: 'cancel' }
            ]
          );
        }}
      >
        <Text style={[styles.pickerText, !value && styles.placeholderText]}>
          {value ? options.find(o => o.value === value)?.label : placeholder}
        </Text>
        <Icon name="chevron-down" size={20} color={COLORS.gray} />
      </TouchableOpacity>
    </View>
  );

  const renderSection = (title, children) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar backgroundColor={COLORS.adminPrimary} barStyle="light-content" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.adminPrimary} />
          <Text style={styles.loadingText}>Loading soil type details...</Text>
          <Text style={styles.heroNote}>Max image size: 1.5 MB</Text>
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
            <Text style={styles.headerTitle}>Edit Soil Type</Text>
            <Text style={styles.headerSubtitle}>Update soil type information</Text>
          </View>
          <TouchableOpacity
            style={[styles.headerButton, saving && styles.disabledButton]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <Icon name="check" size={24} color={COLORS.white} />
            )}
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Top Image Preview */}
      <View style={styles.heroContainer}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.heroImage} resizeMode="cover" />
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
          {imageUrl ? (
            <TouchableOpacity style={[styles.heroActionButton, { backgroundColor: COLORS.error }]} onPress={handleRemoveImage} disabled={saving}>
              <Icon name="delete" size={18} color={COLORS.white} />
              <Text style={styles.heroActionText}>Remove</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Basic Information */}
        {renderSection('Basic Information', (
          <>
            {renderInput('Soil Type Name *', name, setName, 'e.g., Sandy Loam')}
            {renderInput('Description *', description, setDescription, 'Brief description of the soil type', true)}
            {renderInput('Subgroup', subgroup, setSubgroup, 'e.g., Typic Hapludolls')}
          </>
        ))}

        {/* Physical Properties */}
        {renderSection('Physical Properties', (
          <>
            {renderInput('Texture *', texture, setTexture, 'e.g., Sandy loam, Clay, Silt')}
            {renderInput('Structure', structure, setStructure, 'e.g., Granular, Blocky, Platy')}
            {renderInput('Drainage *', drainage, setDrainage, 'e.g., Well-drained, Poorly drained')}
            {renderInput('Permeability', permeability, setPermeability, 'e.g., Moderate, Slow, Rapid')}
            {renderInput('Organic Matter', organicMatter, setOrganicMatter, 'e.g., High, Medium, Low')}
          </>
        ))}

        {/* Chemical Properties */}
        {renderSection('Chemical Properties', (
          <>
            <View style={styles.rangeContainer}>
              <Text style={styles.inputLabel}>pH Range</Text>
              <View style={styles.rangeInputs}>
                <TextInput
                  style={[styles.input, styles.rangeInput]}
                  value={phMin}
                  onChangeText={setPhMin}
                  placeholder="Min pH"
                  placeholderTextColor={COLORS.gray}
                  keyboardType="numeric"
                />
                <Text style={styles.rangeText}>to</Text>
                <TextInput
                  style={[styles.input, styles.rangeInput]}
                  value={phMax}
                  onChangeText={setPhMax}
                  placeholder="Max pH"
                  placeholderTextColor={COLORS.gray}
                  keyboardType="numeric"
                />
              </View>
            </View>
            {renderInput('Nitrogen Level', nitrogen, setNitrogen, 'e.g., High, Medium, Low')}
            {renderInput('Phosphorus Level', phosphorus, setPhosphorus, 'e.g., High, Medium, Low')}
            {renderInput('Potassium Level', potassium, setPotassium, 'e.g., High, Medium, Low')}
          </>
        ))}

        {/* Features and Uses */}
        {renderSection('Features and Uses', (
          <>
            {renderInput('Key Features', keyFeatures, setKeyFeatures, 'Comma-separated features', true)}
            {renderInput('Uses', uses, setUses, 'Comma-separated uses', true)}
            {renderInput('Limitations', limitations, setLimitations, 'Comma-separated limitations', true)}
            {renderInput('Management Practices', managementPractices, setManagementPractices, 'Comma-separated practices', true)}
          </>
        ))}

        {/* Crop Suitability */}
        {renderSection('Crop Suitability', (
          <>
            {renderInput('Suitable Plants & Crops', plantsAndCrops, setPlantsAndCrops, 'Comma-separated crops', true)}
            {renderPicker('Suitability Level', suitabilityLevel, setSuitabilityLevel, SUITABILITY_LEVELS, 'Select suitability level')}
          </>
        ))}

        {/* Additional Information */}
        {renderSection('Additional Information', (
          <>
            {renderInput('Tags', tags, setTags, 'Comma-separated tags for categorization')}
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
  disabledButton: {
    opacity: 0.6,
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
  heroChangeButton: {
    position: 'absolute',
    right: SIZES.padding * 2,
    bottom: SIZES.padding * 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.adminPrimary,
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.base,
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
  heroChangeButtonText: {
    ...FONTS.body3,
    color: COLORS.white,
    marginLeft: SIZES.base / 2,
    fontWeight: '600',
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
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: SIZES.base,
  },
  inputContainer: {
    marginBottom: SIZES.padding,
  },
  inputLabel: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: SIZES.base,
    textTransform: 'uppercase',
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 14,
    backgroundColor: COLORS.white,
  },
  multilineInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    backgroundColor: COLORS.white,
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
    marginBottom: SIZES.padding,
  },
  rangeInputs: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rangeInput: {
    flex: 1,
  },
  rangeText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    marginHorizontal: SIZES.padding,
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
  bottomPadding: {
    height: SIZES.padding * 2,
  },
});

export default EditSoilTypeScreen;
