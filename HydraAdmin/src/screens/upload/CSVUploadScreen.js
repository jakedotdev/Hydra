import React, { useState } from 'react';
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
  Modal,
  TextInput,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SIZES, FONTS } from '../../constants/theme';
import LinearGradient from 'react-native-linear-gradient';
import csvService from '../../services/CSVService';
import FileUploadService from '../../services/FileUploadService';
import { firestore } from '../../config/firebase';
import { writeBatch, collection, doc } from 'firebase/firestore';

const CSVUploadScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const [uploading, setUploading] = useState(false);
  const [uploadType, setUploadType] = useState(null);
  const [uploadResults, setUploadResults] = useState(null);
  const [showResults, setShowResults] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [validation, setValidation] = useState(null);

  // Auto-open actions based on route params
  React.useEffect(() => {
    const params = route?.params || {};
    if (params.type === 'plants' && params.action === 'pick' && !uploading) {
      // Delay a tick to allow screen to mount
      setTimeout(() => {
        pickPlantsFile();
      }, 50);
    }
    if (params.type === 'plants' && params.action === 'paste' && !showPasteModal) {
      setCsvText('Common Name,Scientific Name,Category,Planting Method,Ideal Temperature,Ideal Humidity,Soil Moisture,Soil pH,Light Requirement,Watering Needs,Best Soil Type (Seedling),Best Soil Type (Mature),Key Notes & Tips,Image URL,Image Base64,Tags\nTomato,Solanum lycopersicum,Vegetables,seedling,21-27°C,50-70% RH,60-80% VWC,6.0-6.8,full sun,regular,"Fine, well-drained mix","Sandy loam; rich in organic matter","Needs full sun; stake plants",,,garden; staple');
      setShowPasteModal(true);
    }
  }, [route, uploading, showPasteModal]);

  const uploadOptions = [
    {
      id: 'plants',
      title: 'Upload Plants Data',
      description: 'Import plant information from CSV file',
      icon: 'leaf',
      color: COLORS.success,
      sampleFields: [
        'commonName', 'scientificName', 'category', 'plantingMethod',
        'idealTemperature.min', 'idealTemperature.max',
        'idealHumidity.min', 'idealHumidity.max',
        'soilMoisture.min', 'soilMoisture.max',
        'soilPH.min', 'soilPH.max',
        'lightRequirement', 'wateringNeeds', 'maturityTime',
        'spacing', 'harvestPeriod', 'expectedYield', 'growthHabit',
        'commonPests', 'commonDiseases', 'companionPlants',
        'keyNotesAndTips', 'bestSoilType', 'tags'
      ]
    },
    {
      id: 'soilTypes',
      title: 'Upload Soil Types Data',
      description: 'Import soil type information from CSV file',
      icon: 'earth',
      color: COLORS.warning,
      sampleFields: [
        'name', 'description', 'soilOrder', 'subgroup',
        'texture', 'structure', 'drainage', 'permeability', 'organicMatter',
        'phRange.min', 'phRange.max', 'nitrogen', 'phosphorus', 'potassium',
        'keyFeatures', 'uses', 'limitations', 'managementPractices',
        'plantsAndCrops', 'suitabilityLevel', 'tags'
      ]
    }
  ];

  const handleFileUpload = async (type) => {
    setUploadType(type);
    if (type === 'soilTypes') {
      setCsvText('name,description,texture,drainage,phRange,organicMatter,uses,keyFeatures,plantsAndCrops,tags\nLoam,Balanced soil good for most crops,loam,good,6.0-7.5,medium,"Rich in nutrients; Good drainage","Friable; Retains moisture","Tomato; Corn; Lettuce","general; staple"');
      setShowPasteModal(true);
      return;
    }
    if (type === 'plants') {
      setCsvText('Common Name,Scientific Name,Category,Planting Method,Ideal Temperature,Ideal Humidity,Soil Moisture,Soil pH,Light Requirement,Watering Needs,Best Soil Type (Seedling),Best Soil Type (Mature),Key Notes & Tips,Image URL,Image Base64,Tags\nTomato,Solanum lycopersicum,Vegetables,seedling,21-27°C,50-70% RH,60-80% VWC,6.0-6.8,full sun,regular,"Fine, well-drained mix","Sandy loam; rich in organic matter","Needs full sun; stake plants",,,garden; staple');
      setShowPasteModal(true);
      return;
    }
  };

  // Import validated Plants to Firestore
  const importPlants = async () => {
    if (!validation || !validation.plants || validation.plants.length === 0) {
      Alert.alert('Nothing to import', 'Please validate CSV first.');
      return;
    }
    try {
      setUploading(true);
      const batch = writeBatch(firestore);
      const coll = collection(firestore, 'plants');
      validation.plants.forEach((plant) => {
        const ref = doc(coll);
        batch.set(ref, plant.toFirestore());
      });
      await batch.commit();
      Alert.alert('Success', `Imported ${validation.plants.length} plants.`, [
        { text: 'OK', onPress: () => { setShowPasteModal(false); setShowResults(false); setCsvText(''); navigation.goBack(); } }
      ]);
    } catch (err) {
      console.error('[HYDRA-ADMIN] Import error (plants):', err);
      Alert.alert('Import Error', err.message || 'Failed to import CSV');
    } finally {
      setUploading(false);
    }
  };

  // Validate pasted CSV (Plants)
  const validatePlants = async () => {
    try {
      setUploading(true);
      const result = await csvService.importPlants(csvText, { validateOnly: true });
      setValidation(result);
      setUploadResults({
        successful: result.plants.map((p, idx) => ({ name: p.commonName, id: `${idx}`, plant: p })),
        errors: result.errors.map(e => ({ row: e.row, error: (e.errors && e.errors.join(', ')) || 'Invalid row' })),
      });
      setShowResults(true);
    } catch (err) {
      console.error('[HYDRA-ADMIN] Validation error (plants):', err);
      Alert.alert('Validation Error', err.message || 'Failed to validate CSV');
    } finally {
      setUploading(false);
    }
  };

  // Pick CSV/XLSX for Plants (uses FileUploadService picker + readTextWithFallback)
 // src/screens/upload/CSVUploadScreen.js
const pickPlantsFile = async () => {
  try {
    setUploadType('plants');
    setUploading(true);
    const result = await FileUploadService.pickAndParsePlantsFile();
    setValidation(result);
    setUploadResults({
      successful: result.plants.map((p, idx) => ({ name: p.commonName, id: `${idx}`, plant: p })),
      errors: result.errors.map(e => ({ row: e.row, error: (e.errors && e.errors.join(', ')) || 'Invalid row' })),
    });
    setShowResults(true);
    setShowPasteModal(false);
  } catch (err) {
    const msg = String(err?.message || '').toLowerCase();
    if (msg.includes('cancel')) return;
    Alert.alert('File Read Issue', 'We could not read that file. You can paste CSV text instead.', [
      { text: 'Paste CSV', onPress: () => {
          setCsvText('Common Name,Scientific Name,Category,Planting Method,Ideal Temperature,Ideal Humidity,Soil Moisture,Soil pH,Light Requirement,Watering Needs,Best Soil Type (Seedling),Best Soil Type (Mature),Key Notes & Tips,Image URL,Image Base64,Tags');
          setShowPasteModal(true);
        }
      },
      { text: 'OK' }
    ]);
  } finally {
    setUploading(false);
  }
};

  // Pick CSV/XLSX for Soil Types using FileUploadService
  const pickSoilTypesFile = async () => {
    try {
      setUploadType('soilTypes');
      setUploading(true);
      const soilTypes = await FileUploadService.pickAndParseSoilTypeFile();

      if (!soilTypes || soilTypes.length === 0) {
        Alert.alert('No Data', 'No soil types found in the selected file.');
        return;
      }

      // Populate validation and results to reuse existing UI
      setValidation({ soilTypes, errors: [] });
      setUploadResults({
        successful: soilTypes.map((s, idx) => ({ name: s.name, id: `${idx}` })),
        errors: [],
      });
      setShowResults(true);
      setShowPasteModal(false);
    } catch (err) {
      const msg = String(err?.message || '').toLowerCase();
      // Silently ignore user cancel
      if (msg.includes('cancel')) {
        console.log('[HYDRA-ADMIN] File import cancelled by user');
        return;
      }
      console.error('[HYDRA-ADMIN] File import error:', err);
      Alert.alert('File Import Error', err.message || 'Failed to import file.');
    } finally {
      setUploading(false);
    }
  };

  const simulateCSVImport = async (type) => {
    try {
      setUploading(true);
      
      // Simulate processing delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Create mock results
      const mockResults = {
        successful: [
          { name: `Sample ${type} 1`, id: '1' },
          { name: `Sample ${type} 2`, id: '2' },
          { name: `Sample ${type} 3`, id: '3' }
        ],
        errors: [
          { row: 4, error: 'Missing required field: name' },
          { row: 7, error: 'Invalid data format' }
        ]
      };

      setUploadResults(mockResults);
      setShowResults(true);

      Alert.alert(
        'Demo Import Completed',
        `Simulated import of ${mockResults.successful.length} ${type} records with ${mockResults.errors.length} errors.`
      );

    } catch (error) {
      console.error('[HYDRA-ADMIN] Error in demo import:', error);
      Alert.alert('Error', 'Demo import failed.');
    } finally {
      setUploading(false);
    }
  };

  const exportSampleCSV = async (type) => {
    try {
      let sampleData = '';
      if (type === 'plants') {
        sampleData = [
          'commonName,scientificName,category,plantingMethod,idealTemperature,idealHumidity,soilMoisture,soilPH,lightRequirement,wateringNeeds,tags',
          'Tomato,Solanum lycopersicum,Vegetables,seedling,21-27°C,50-70% RH,60-80% VWC,6.0-6.8,full-sun,medium,garden; staple'
        ].join('\n');
      } else if (type === 'soilTypes') {
        sampleData = [
          'name,description,texture,drainage,phRange,organicMatter,uses,keyFeatures,plantsAndCrops,tags',
          'Loam,Balanced soil good for most crops,loam,good,6.0-7.5,medium,"Rich in nutrients; Good drainage","Friable; Retains moisture","Tomato; Corn; Lettuce","general; staple"'
        ].join('\n');
      }

      Alert.alert(
        'Sample CSV Generated',
        'Sample CSV data has been generated. Copy from the next dialog.',
        [
          {
            text: 'View Sample',
            onPress: () => {
              Alert.alert('Sample CSV Data', sampleData.substring(0, 800));
            }
          },
          { text: 'OK' }
        ]
      );
    } catch (error) {
      console.error('[HYDRA-ADMIN] Error generating sample:', error);
      Alert.alert('Error', 'Failed to generate sample CSV');
    }
  };

  // Validate pasted CSV (Soil Types)
  const validateSoilTypes = async () => {
    try {
      setUploading(true);
      const result = await csvService.importSoilTypes(csvText, { validateOnly: true });
      setValidation(result);
      setUploadResults({
        successful: result.soilTypes.map((s, idx) => ({ name: s.name, id: `${idx}` })),
        errors: result.errors.map(e => ({ row: e.row, error: (e.errors && e.errors.join(', ')) || 'Invalid row' })),
      });
      setShowResults(true);
    } catch (err) {
      console.error('[HYDRA-ADMIN] Validation error:', err);
      Alert.alert('Validation Error', err.message || 'Failed to validate CSV');
    } finally {
      setUploading(false);
    }
  };

  // Import validated Soil Types to Firestore
  const importSoilTypes = async () => {
    if (!validation || !validation.soilTypes || validation.soilTypes.length === 0) {
      Alert.alert('Nothing to import', 'Please validate CSV first.');
      return;
    }
    try {
      setUploading(true);
      const batch = writeBatch(firestore);
      const coll = collection(firestore, 'soilTypes');
      validation.soilTypes.forEach((soil) => {
        const ref = doc(coll);
        batch.set(ref, soil.toFirestore());
      });
      await batch.commit();
      Alert.alert('Success', `Imported ${validation.soilTypes.length} soil types.`, [
        { text: 'OK', onPress: () => { setShowPasteModal(false); setShowResults(false); setCsvText(''); navigation.goBack(); } }
      ]);
    } catch (err) {
      console.error('[HYDRA-ADMIN] Import error:', err);
      Alert.alert('Import Error', err.message || 'Failed to import CSV');
    } finally {
      setUploading(false);
    }
  };

  // Modal to paste CSV for Soil Types
  const renderPasteModal = () => (
    <Modal
      visible={showPasteModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowPasteModal(false)}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Paste {uploadType === 'plants' ? 'Plants' : 'Soil Types'} CSV</Text>
          <TouchableOpacity style={styles.modalCloseButton} onPress={() => setShowPasteModal(false)}>
            <Icon name="close" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          <Text style={styles.instructionsText}>
            {uploadType === 'plants'
              ? 'Paste CSV text below. Example headers: Common Name, Scientific Name, Category, Planting Method, Ideal Temperature, Ideal Humidity, Soil Moisture, Soil pH, Light Requirement, Watering Needs, Best Soil Type (Seedling), Best Soil Type (Mature), Key Notes & Tips, Image URL, Image Base64, Tags'
              : 'Paste CSV text below. Example headers: name, description, texture, drainage, phRange, organicMatter, uses, keyFeatures, plantsAndCrops, tags'}
          </Text>
          <TextInput
            style={styles.csvInput}
            value={csvText}
            onChangeText={setCsvText}
            placeholder="name,description,...\nLoam,Balanced soil,..."
            placeholderTextColor={COLORS.gray}
            multiline
            numberOfLines={12}
          />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: SIZES.padding }}>
            <TouchableOpacity style={styles.validateButton} onPress={uploadType === 'plants' ? validatePlants : validateSoilTypes} disabled={uploading}>
              {uploading ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <>
                  <Icon name="check" size={16} color={COLORS.white} />
                  <Text style={styles.validateButtonText}>Validate</Text>
                </>
              )}
            </TouchableOpacity>

            {uploadType === 'plants' ? (
              <TouchableOpacity style={[styles.importButton, { opacity: validation?.plants?.length ? 1 : 0.5 }]} onPress={importPlants} disabled={uploading || !validation?.plants?.length}>
                {uploading ? (
                  <ActivityIndicator color={COLORS.white} size="small" />
                ) : (
                  <>
                    <Icon name="database-import" size={16} color={COLORS.white} />
                    <Text style={styles.importButtonText}>Import</Text>
                  </>
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={[styles.importButton, { opacity: validation?.soilTypes?.length ? 1 : 0.5 }]} onPress={importSoilTypes} disabled={uploading || !validation?.soilTypes?.length}>
                {uploading ? (
                  <ActivityIndicator color={COLORS.white} size="small" />
                ) : (
                  <>
                    <Icon name="database-import" size={16} color={COLORS.white} />
                    <Text style={styles.importButtonText}>Import</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  const renderUploadOption = (option) => (
    <TouchableOpacity
      key={option.id}
      style={[styles.uploadCard, { borderLeftColor: option.color }]}
      onPress={() => handleFileUpload(option.id)}
      disabled={uploading}
    >
      <View style={styles.uploadHeader}>
        <View style={[styles.uploadIcon, { backgroundColor: option.color }]}> 
          <Icon name={option.icon} size={24} color={COLORS.white} />
        </View>
        <View style={styles.uploadInfo}>
          <Text style={styles.uploadTitle}>{option.title}</Text>
          <Text style={styles.uploadDescription}>{option.description}</Text>
        </View>
        <Icon name="upload" size={20} color={COLORS.adminPrimary} />
      </View>
      
      <View style={styles.uploadActions}>
        <TouchableOpacity
          style={styles.sampleButton}
          onPress={() => exportSampleCSV(option.id)}
        >
          <Icon name="download" size={16} color={COLORS.adminPrimary} />
          <Text style={styles.sampleButtonText}>Sample CSV</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.fieldsButton}
          onPress={() => {
            Alert.alert(
              'Required Fields',
              option.sampleFields.join(', '),
              [{ text: 'OK' }]
            );
          }}
        >
          <Icon name="format-list-bulleted" size={16} color={COLORS.textSecondary} />
          <Text style={styles.fieldsButtonText}>View Fields</Text>
        </TouchableOpacity>
      </View>
      {/* File picker for soil types and plants */}
      {(option.id === 'soilTypes' || option.id === 'plants') && (
        <View style={[styles.uploadActions, { marginTop: SIZES.base }]}>
          <TouchableOpacity
            style={styles.pickButton}
            onPress={option.id === 'soilTypes' ? pickSoilTypesFile : pickPlantsFile}
            disabled={uploading}
          >
            {uploading ? (
              <ActivityIndicator color={COLORS.white} size="small" />
            ) : (
              <>
                <Icon name="file-upload" size={16} color={COLORS.white} />
                <Text style={styles.pickButtonText}>Pick CSV/XLSX</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderResultsModal = () => (
    <Modal
      visible={showResults}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowResults(false)}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Upload Results</Text>
          <TouchableOpacity
            style={styles.modalCloseButton}
            onPress={() => setShowResults(false)}
          >
            <Icon name="close" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          {uploadResults && (
            <>
              {/* Summary */}
              <View style={styles.summaryCard}>
                <Text style={styles.summaryTitle}>Import Summary</Text>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Successful:</Text>
                  <Text style={[styles.summaryValue, { color: COLORS.success }]}>
                    {uploadResults.successful.length}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Failed:</Text>
                  <Text style={[styles.summaryValue, { color: COLORS.error }]}>
                    {uploadResults.errors.length}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Total:</Text>
                  <Text style={styles.summaryValue}>
                    {uploadResults.successful.length + uploadResults.errors.length}
                  </Text>
                </View>
              </View>

              {/* Successfully Imported list (preview) */}
              {uploadResults.successful.length > 0 && (
                <View style={styles.resultSection}>
                  <Text style={styles.sectionTitle}>Successfully Imported</Text>
                  {uploadResults.successful.slice(0, 5).map((record, index) => {
                    const p = record.plant;
                    const h = p?.idealHumidity;
                    const m = p?.soilMoisture;
                    const range = (a, b) => `${a}\u2013${b}`; // en dash
                    const hText = h ? `${range(h.min, h.max)}% RH` : '';
                    const mText = m ? `${range(m.min, m.max)}% VWC` : '';
                    // Map categories to actual values for display
                    const light = (p?.lightRequirement || '').toLowerCase();
                    const watering = (p?.wateringNeeds || '').toLowerCase();
                    const lightText = light === 'full-sun' || light === 'full sun' ? '6–8h sunlight'
                      : light === 'partial-shade' || light === 'partial shade' ? '3–6h sunlight'
                      : light === 'shade' ? '<3h sunlight' : '';
                    const waterText = watering === 'low' ? '1–2x/week'
                      : watering === 'medium' ? '2–4x/week'
                      : watering === 'high' ? 'daily' : '';
                    return (
                      <View key={index} style={styles.recordItem}>
                        <Icon name="check-circle" size={16} color={COLORS.success} />
                        <View style={{ marginLeft: SIZES.base }}>
                          <Text style={styles.recordText}>
                            {record.name || record.commonName || `Record ${index + 1}`}
                          </Text>
                          {uploadType === 'plants' && (hText || mText || lightText || waterText) ? (
                            <Text style={[styles.recordText, { color: COLORS.textSecondary, fontSize: 12 }] }>
                              {hText ? `Humidity: ${hText}` : ''}
                              {(hText && (mText || lightText || waterText)) ? '  ·  ' : ''}
                              {mText ? `Soil Moisture: ${mText}` : ''}
                              {((mText || hText) && (lightText || waterText)) ? '  ·  ' : ''}
                              {lightText ? `Light: ${lightText}` : ''}
                              {lightText && waterText ? '  ·  ' : ''}
                              {waterText ? `Watering: ${waterText}` : ''}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    );
                  })}
                  {uploadResults.successful.length > 5 && (
                    <Text style={styles.moreText}>
                      ...and {uploadResults.successful.length - 5} more
                    </Text>
                  )}
                </View>
              )}
              {uploadResults.errors.length > 0 && (
                <View style={styles.resultSection}>
                  <Text style={styles.sectionTitle}>Failed Records</Text>
                  {uploadResults.errors.slice(0, 10).map((error, index) => (
                    <View key={index} style={styles.errorItem}>
                      <Icon name="close-circle" size={16} color={COLORS.error} />
                      <Text style={styles.errorText}>
                        {error.message || `Error ${index + 1}`}
                      </Text>
                    </View>
                  ))}
                  {uploadResults.errors.length > 10 && (
                    <Text style={styles.moreText}>
                      ...and {uploadResults.errors.length - 10} more errors
                    </Text>
                  )}
                </View>
              )}

              {/* Import Action for parsed Soil Types */}
              {uploadType === 'soilTypes' && validation?.soilTypes?.length > 0 && (
                <View style={{ marginTop: SIZES.padding }}>
                  <TouchableOpacity
                    style={styles.importButton}
                    onPress={importSoilTypes}
                    disabled={uploading}
                  >
                    {uploading ? (
                      <ActivityIndicator color={COLORS.white} size="small" />
                    ) : (
                      <>
                        <Icon name="database-import" size={16} color={COLORS.white} />
                        <Text style={styles.importButtonText}>Import to Firestore</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              )}

              {/* Import Action for parsed Plants */}
              {uploadType === 'plants' && validation?.plants?.length > 0 && (
                <View style={{ marginTop: SIZES.padding }}>
                  <TouchableOpacity
                    style={styles.importButton}
                    onPress={importPlants}
                    disabled={uploading}
                  >
                    {uploading ? (
                      <ActivityIndicator color={COLORS.white} size="small" />
                    ) : (
                      <>
                        <Icon name="database-import" size={16} color={COLORS.white} />
                        <Text style={styles.importButtonText}>Import to Firestore</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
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
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-left" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>CSV Data Import</Text>
            <Text style={styles.headerSubtitle}>Upload and manage your data</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Instructions */}
        <View style={styles.instructionsCard}>
          <Icon name="information" size={24} color={COLORS.adminPrimary} />
          <View style={styles.instructionsContent}>
            <Text style={styles.instructionsTitle}>How to Import Data</Text>
            <Text style={styles.instructionsText}>
              1. Download a sample CSV template{'\n'}
              2. Fill in your data following the format{'\n'}
              3. Upload your CSV file{'\n'}
              4. Review the import results
            </Text>
          </View>
        </View>

        {/* Upload Options */}
        <View style={styles.uploadSection}>
          <Text style={styles.sectionTitle}>Select Data Type to Import</Text>
          {uploadOptions.map(renderUploadOption)}
        </View>

        {/* Loading Indicator */}
        {uploading && (
          <View style={styles.loadingOverlay}>
            <View style={styles.loadingCard}>
              <ActivityIndicator size="large" color={COLORS.adminPrimary} />
              <Text style={styles.loadingText}>
                Processing {uploadType} data...
              </Text>
            </View>
          </View>
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>

      {renderResultsModal()}
      {renderPasteModal()}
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SIZES.padding,
  },
  instructionsCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    marginBottom: SIZES.padding * 1.5,
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  instructionsContent: {
    flex: 1,
    marginLeft: SIZES.padding,
  },
  instructionsTitle: {
    ...FONTS.h3,
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: SIZES.base,
  },
  instructionsText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  uploadSection: {
    marginBottom: SIZES.padding,
  },
  sectionTitle: {
    ...FONTS.h3,
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: SIZES.padding,
  },
  uploadCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    marginBottom: SIZES.padding,
    borderLeftWidth: 4,
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  uploadHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.padding,
  },
  uploadIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadInfo: {
    flex: 1,
    marginLeft: SIZES.padding,
  },
  uploadTitle: {
    ...FONTS.h3,
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  uploadDescription: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  uploadActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sampleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightGray,
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.base,
    borderRadius: SIZES.radius / 2,
    flex: 0.48,
  },
  sampleButtonText: {
    ...FONTS.body3,
    color: COLORS.adminPrimary,
    fontSize: 12,
    fontWeight: '600',
    marginLeft: SIZES.base / 2,
  },
  fieldsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.border,
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.base,
    borderRadius: SIZES.radius / 2,
    flex: 0.48,
  },
  fieldsButtonText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginLeft: SIZES.base / 2,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: SIZES.padding * 2,
    alignItems: 'center',
    elevation: 8,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  loadingText: {
    ...FONTS.body2,
    color: COLORS.textPrimary,
    marginTop: SIZES.padding,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SIZES.padding,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  modalTitle: {
    ...FONTS.h2,
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '600',
  },
  modalCloseButton: {
    padding: SIZES.base,
  },
  modalContent: {
    flex: 1,
    padding: SIZES.padding,
  },
  summaryCard: {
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
  summaryTitle: {
    ...FONTS.h3,
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: SIZES.padding,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.base,
  },
  summaryLabel: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  summaryValue: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  resultSection: {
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
  recordItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SIZES.base / 2,
  },
  recordText: {
    ...FONTS.body3,
    color: COLORS.textPrimary,
    fontSize: 14,
    marginLeft: SIZES.base,
  },
  errorItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: SIZES.base,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  errorContent: {
    flex: 1,
    marginLeft: SIZES.base,
  },
  errorRow: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  errorMessage: {
    ...FONTS.body3,
    color: COLORS.error,
    fontSize: 12,
    marginTop: 2,
  },
  moreText: {
    ...FONTS.body3,
    color: COLORS.textSecondary,
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: SIZES.base,
  },
  bottomPadding: {
    height: SIZES.padding * 2,
  },
  csvInput: {
    minHeight: 200,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.textPrimary,
  },
  validateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.adminPrimary,
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.base,
    borderRadius: SIZES.radius,
    flex: 0.48,
    justifyContent: 'center',
  },
  validateButtonText: {
    ...FONTS.body3,
    color: COLORS.white,
    fontWeight: '600',
    marginLeft: SIZES.base / 2,
  },
  importButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.success,
    paddingHorizontal: SIZES.padding,
    paddingVertical: SIZES.base,
    borderRadius: SIZES.radius,
    flex: 0.48,
    justifyContent: 'center',
  },
  importButtonText: {
    ...FONTS.body3,
    color: COLORS.white,
    fontWeight: '600',
    marginLeft: SIZES.base / 2,
  },
});

export default CSVUploadScreen;
