import { Platform, Alert } from 'react-native';
import XLSX from 'xlsx';
import Papa from 'papaparse';
import RNFS from 'react-native-fs';
import { Buffer } from 'buffer';
import csvService from './CSVService';

class FileUploadService {
  /**
   * Resolve document picker functions/types in a compatible way across forks/versions.
   */
  static getDocumentPicker() {
    try {
      // Use require to avoid bundling issues with different export shapes
      const mod = require('@react-native-documents/picker');
      const root = mod?.default ? mod.default : mod;
      const pickSingle = mod?.pickSingle || root?.pickSingle || mod?.pick || root?.pick;
      const types = mod?.types || root?.types || { allFiles: '*/*' };
      return { pickSingle, types };
    } catch (e) {
      return { pickSingle: undefined, types: { allFiles: '*/*' } };
    }

  }

  /**
   * Pick and parse Plants CSV/XLSX (mirrors soil types flow)
   * Returns CSVService.importPlants validation result when validateOnly=true
   */
  static async pickAndParsePlantsFile() {
    try {
      if (Platform.OS === 'ios') {
        return await this.pickPlantsFileIOS();
      } else {
        return await this.pickPlantsFileAndroid();
      }
    } catch (error) {
      console.error('[FILE-UPLOAD] Plants Error:', error);
      const code = error?.code || error?.errorCode;
      if (code === 'DOCUMENT_PICKER_CANCELED') {
        throw error;
      }
      throw error;
    }
  }

  static async pickPlantsFileAndroid() {
    const { pickSingle, types } = this.getDocumentPicker();
    const safeTypes = types?.allFiles ? [types.allFiles] : ['*/*'];
    if (typeof pickSingle !== 'function') {
      throw new TypeError('Document picker is not available (pickSingle is undefined)');
    }
    const picked = await pickSingle({ type: safeTypes, allowMultiSelection: false, copyTo: 'cachesDirectory' });
    const file = Array.isArray(picked) ? picked[0] : picked;
    const rawUri = file?.fileCopyUri || file?.uri || file?.path;
    const fileUri = (file?.path && typeof file.path === 'string') ? file.path : (rawUri?.startsWith('file://') ? rawUri.replace('file://', '') : rawUri);

    // Determine extension
    const nameLower = String(file?.name || '').toLowerCase();
    const uriLower = String(rawUri || '').toLowerCase();
    const isCSV = nameLower.endsWith('.csv') || uriLower.endsWith('.csv');
    const isXLSX = nameLower.endsWith('.xlsx') || uriLower.endsWith('.xlsx');
    const isXLS = nameLower.endsWith('.xls') || uriLower.endsWith('.xls');

    if (isCSV) {
      const csvText = await this.readTextWithFallback(fileUri);
      return await csvService.importPlants(csvText, { validateOnly: true });
    }
    if (isXLSX || isXLS) {
      const buffer = await this.readBufferWithFallback(fileUri);
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];

      // Read as 2D array to detect proper header row (some sheets have banner/title rows)
      const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false });
      const expectedHeaders = [
        'common name','local name','scientific name','category','ideal temperature','ideal humidity',
        'soil moisture','soil ph','light requirement','watering needs',
        'best soil type (seedling)','best soil type (mature)','key notes & tips'
      ];
      let headerIdx = 0;
      for (let i = 0; i < Math.min(rows.length, 10); i++) {
        const r = rows[i] || [];
        const lowered = r.map(c => String(c || '').trim().toLowerCase());
        const hits = expectedHeaders.reduce((acc, h) => acc + (lowered.includes(h) ? 1 : 0), 0);
        if (hits >= 2) { // consider it header if at least two expected columns are present
          headerIdx = i;
          break;
        }
      }
      const sliced = rows.slice(headerIdx);
      // Rebuild CSV from sliced rows
      const csvText = sliced.map(r => r.map(v => {
        let s = String(v ?? '');
        if (s.includes(',') || s.includes('"') || s.includes('\n')) {
          s = '"' + s.replace(/"/g, '""') + '"';
        }
        return s;
      }).join(',')).join('\n');

      return await csvService.importPlants(csvText, { validateOnly: true });
    }
    throw new Error('Unsupported file format. Please select CSV or Excel files.');
  }

  static async pickPlantsFileIOS() {
    // iOS uses same implementation as Android
    return this.pickPlantsFileAndroid();
  }
  /**
   * Main method to pick and parse soil type files
   */
  static async pickAndParseSoilTypeFile() {
    try {
      if (Platform.OS === 'ios') {
        return await this.pickFileIOS();
      } else {
        return await this.pickFileAndroid();
      }
    } catch (error) {
      console.error('[FILE-UPLOAD] Error:', error);
      const code = error?.code || error?.errorCode;
      // Propagate only explicit picker-cancel code; avoid false positives from generic messages
      if (code === 'DOCUMENT_PICKER_CANCELED') {
        throw error;
      }
      return this.handleFileError(error);
    }
  }

  /**
   * Simplified file picker for both platforms
   */
  static async pickFileAndroid() {
    try {
      // Use the correct Document Picker API
      const { pickSingle, types } = this.getDocumentPicker();
      const safeTypes = types?.allFiles
        ? [types.allFiles]
        : ['*/*'];
      if (typeof pickSingle !== 'function') {
        throw new TypeError('Document picker is not available (pickSingle is undefined)');
      }
      const picked = await pickSingle({
        type: safeTypes,
        allowMultiSelection: false,
        copyTo: 'cachesDirectory',
      });

      // Some pickers return an array, normalize to a single file object
      const file = Array.isArray(picked) ? picked[0] : picked;

      // Normalize uri across variants (prefer copied file path for RNFS)
      const normalizedUri = file?.fileCopyUri || file?.uri || file?.path;
      console.log('[FILE-UPLOAD] Picked file:', {
        keys: file ? Object.keys(file) : null,
        name: file?.name,
        uri: file?.uri,
        fileCopyUri: file?.fileCopyUri,
        path: file?.path,
        type: file?.type,
      });
      if (file && normalizedUri) {
        return await this.processSelectedFile({ ...file, uri: normalizedUri, fileCopyUri: file?.fileCopyUri });
      }
      // If we got here with a defined picked value but no usable uri, treat as error
      if (picked) {
        throw new Error('Selected file has no accessible URI');
      }
      // Otherwise, normalize cancel across picker variants
      throw new Error('User cancelled file selection');
    } catch (error) {
      // Newer picker may not expose isCancel; rely on code/message
      const code = error?.code || error?.errorCode;
      const msg = String(error?.message || '').toLowerCase();
      if (code === 'DOCUMENT_PICKER_CANCELED' || msg.includes('cancel')) {
        throw new Error('User cancelled file selection');
      }
      throw error;
    }
  }

  static async pickFileIOS() {
    // iOS uses the same picker
    return this.pickFileAndroid();
  }

  /**
   * Process the selected file
   */
  static async processSelectedFile(file) {
    try {
      console.log('[FILE-UPLOAD] Processing file:', file);

      // Check file type
      const fileName = file.name || '';
      const rawUri = file.fileCopyUri || file.uri || file.path;
      // Normalize to an absolute filesystem path for RNFS
      const fileUri = (file.path && typeof file.path === 'string')
        ? file.path
        : (rawUri?.startsWith('file://') ? rawUri.replace('file://', '') : rawUri);

      if (!fileUri) {
        throw new Error('File URI is missing');
      }

      // Determine extension from name or uri
      const lowerName = (fileName || '').toLowerCase();
      const lowerUri = (rawUri || '').toLowerCase();
      const isCSV = lowerName.endsWith('.csv') || lowerUri.endsWith('.csv');
      const isXLSX = lowerName.endsWith('.xlsx') || lowerUri.endsWith('.xlsx');
      const isXLS = lowerName.endsWith('.xls') || lowerUri.endsWith('.xls');

      if (isCSV) {
        return await this.processCSVFile(fileUri);
      } else if (isXLSX || isXLS) {
        return await this.processXLSXFile(fileUri);
      } else {
        throw new Error('Unsupported file format. Please select CSV or Excel files.');
      }
    } catch (error) {
      console.error('[FILE-UPLOAD] File processing error:', error);
      throw error;
    }
  }

  /**
   * Read text content with RNFS first, then fetch fallback for content:// URIs
   */
  static async readTextWithFallback(fileUri) {
    try {
      return await RNFS.readFile(fileUri, 'utf8');
    } catch (err) {
      // Fallback for Android content URIs
      try {
        if (typeof fileUri === 'string' && fileUri.startsWith('content://')) {
          const res = await fetch(fileUri);
          if (!res || !res.ok) throw new Error(`Failed to fetch content URI: ${res?.status}`);
          return await res.text();
        }
      } catch (e) {
        throw new Error(e?.message || 'Failed to fetch content URI');
      }
      throw new Error('Failed to read file from cache path. Please reselect the file.');
    }
  }

  /**
   * Read binary content as Buffer with RNFS first, then fetch arrayBuffer fallback
   */
  static async readBufferWithFallback(fileUri) {
    try {
      const base64Content = await RNFS.readFile(fileUri, 'base64');
      return Buffer.from(base64Content, 'base64');
    } catch (err) {
      // Fallback for Android content URIs
      try {
        if (typeof fileUri === 'string' && fileUri.startsWith('content://')) {
          const res = await fetch(fileUri);
          if (!res || !res.ok) throw new Error(`Failed to fetch content URI: ${res?.status}`);
          const ab = await res.arrayBuffer();
          return Buffer.from(ab);
        }
      } catch (e) {
        throw new Error(e?.message || 'Failed to fetch content URI');
      }
      throw new Error('Failed to read binary file from cache path. Please reselect the file.');
    }
  }

  /**
   * Process CSV file
   */
  static async processCSVFile(fileUri) {
    try {
      // Read file content with fallback (supports content://)
      const fileContent = await this.readTextWithFallback(fileUri);
      
      return new Promise((resolve, reject) => {
        Papa.parse(fileContent, {
          header: true,
          skipEmptyLines: true,
          complete: (results) => {
            if (results.errors.length > 0) {
              reject(new Error(`CSV parsing error: ${results.errors[0].message}`));
              return;
            }
            
            const soilTypes = this.transformDataToSoilTypes(results.data);
            resolve(soilTypes);
          },
          error: (error) => {
            reject(new Error(`CSV parsing failed: ${error.message}`));
          }
        });
      });
    } catch (error) {
      throw new Error(`Failed to read CSV file: ${error.message}`);
    }
  }

  /**
   * Process Excel file
   */
  static async processXLSXFile(fileUri) {
    try {
      // Read file into Buffer with fallback
      const buffer = await this.readBufferWithFallback(fileUri);

      // Read workbook
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      // Convert to JSON
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      if (jsonData.length < 2) {
        throw new Error('Excel file must contain at least a header row and one data row');
      }
      
      // Convert to object array
      const headers = jsonData[0].map(h => String(h).trim().toLowerCase());
      const rows = jsonData.slice(1).map(row => {
        const obj = {};
        headers.forEach((header, index) => {
          obj[header] = row[index] !== undefined ? String(row[index]) : '';
        });
        return obj;
      });
      
      const soilTypes = this.transformDataToSoilTypes(rows);
      return soilTypes;
    } catch (error) {
      throw new Error(`Excel file processing failed: ${error.message}`);
    }
  }

  /**
   * Transform parsed data to soil type objects
   */
  static transformDataToSoilTypes(data) {
    // Import SoilType class
    const { SoilType } = require('../models/SoilType');
    
    return data
      .map((row, index) => {
        try {
          // Flexible column name mapping
          const soilOrder = row['soil order'] || row['Soil Order'] || row['soil_order'] || row.name || row.soil_name || row.type || '';
          
          if (!soilOrder.trim()) {
            console.warn(`Skipping row ${index + 1}: Missing soil order`);
            return null;
          }

          // Prepare data for SoilType.fromImportedData
          const featuresDiagnostics = row['Key Features / Diagnostics'] || row['key features / diagnostics'] || row['key features'] || row['key_features'] || row.features || '';
          const usesLimitations = row['Uses / Limitations'] || row['uses / limitations'] || row.uses || row.application || '';
          const plantsCrops = row['Plants / Crops Suited'] || row['plants / crops suited'] || row['suitable plants'] || row['suitable_plants'] || row.plants || '';
          const cropsOnly = row['suitable crops'] || row['suitable_crops'] || row.crops || '';
          const descLinks = row['Description Links'] || row['description links'] || row.references || row.links || '';
          const sampleImage = row['Sample Image'] || row['sample image'] || row['Image URL'] || row['image url'] || row.image || '';
          const sampleImagesMulti = row['Sample Images'] || row['sample images'] || '';

          const importedData = {
            name: soilOrder,
            description: row.description || `${soilOrder} soil type`,
            keyFeatures: this.parseArrayField(featuresDiagnostics),
            diagnostics: this.parseArrayField(featuresDiagnostics),
            uses: this.parseArrayField(usesLimitations),
            limitations: this.parseArrayField(row.limitations || row.constraints || ''),
            suitablePlants: this.parseArrayField(plantsCrops),
            suitableCrops: this.parseArrayField(cropsOnly),
            texture: row.texture || 'Loam',
            drainage: row.drainage || 'Well-drained',
            phRange: row['ph range'] || row.ph || '6.0-7.0',
            organicMatter: row['organic matter'] || row.organic || 'Medium',
            fertility: row.fertility || 'Medium',
            descriptionLinks: this.parseArrayField(descLinks),
            sampleImages: this.parseArrayField(sampleImagesMulti || sampleImage),
            imageUrl: sampleImage,
            soilOrder: soilOrder,
            createdAt: new Date(),
            updatedAt: new Date()
          };

          

          // Use the new fromImportedData method
          return SoilType.fromImportedData(importedData);
        } catch (error) {
          console.warn(`Error processing row ${index + 1}:`, error);
          return null;
        }
      })
      .filter(row => row !== null); // Remove null entries
  }

  /**
   * Parse array fields from string
   */
  static parseArrayField(value) {
    if (!value || typeof value !== 'string') return [];
    
    return value
      .split(/[,;]/)
      .map(item => item.trim())
      .filter(item => item.length > 0);
  }

  /**
   * Error handling with user-friendly messages
   */
  static handleFileError(error) {
    const userMessage = this.getUserFriendlyErrorMessage(error);
    
    return new Promise((resolve, reject) => {
      Alert.alert(
        'File Upload Error',
        userMessage,
        [
          {
            text: 'Use Sample Data',
            onPress: () => resolve(this.generateSampleData())
          },
          {
            text: 'Try Again',
            onPress: () => {
              this.pickAndParseSoilTypeFile()
                .then(resolve)
                .catch(reject);
            }
          },
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => reject(error)
          }
        ]
      );
    });
  }

  static getUserFriendlyErrorMessage(error) {
    const message = error.message || 'Unknown error occurred';
    
    if (message.includes('cancelled')) {
      return 'File selection was cancelled.';
    } else if (message.includes('permission') || message.includes('access')) {
      return 'Permission denied. Please allow file access and try again.';
    } else if (message.includes('format') || message.includes('unsupported')) {
      return 'Unsupported file format. Please select CSV or Excel files.';
    } else if (message.includes('not found') || message.includes('exist')) {
      return 'File not found. Please check the file path and try again.';
    } else {
      return `Error: ${message}`;
    }
  }

  /**
   * Generate sample data for testing
   */
  static generateSampleData() {
    const sampleData = [
      {
        'soil order': 'Mollisols',
        'description': 'Dark fertile soils with thick organic surface layer',
        'key features': 'High organic matter; Excellent structure; High fertility',
        'uses': 'Agriculture; Grasslands; Food production',
        'limitations': 'Limited in arid regions; Erosion susceptible',
        'suitable plants': 'Corn; Soybeans; Wheat; Prairie grasses',
        'texture': 'Loam',
        'drainage': 'Well-drained',
        'ph range': '6.0-7.5',
        'organic matter': 'High',
        'fertility': 'Very High'
      },
      {
        'soil order': 'Vertisols',
        'description': 'Clay-rich soils that shrink and swell with moisture',
        'key features': 'High clay content; Shrink-swell behavior; Deep cracks',
        'uses': 'Cotton; Rice; Sugarcane',
        'limitations': 'Difficult to work; Poor drainage',
        'suitable plants': 'Cotton; Rice; Sugarcane',
        'texture': 'Heavy clay',
        'drainage': 'Poor to moderate',
        'ph range': '6.5-8.5',
        'organic matter': 'Moderate',
        'fertility': 'Moderate'
      }
    ];

    return this.transformDataToSoilTypes(sampleData);
  }

  /**
   * Validate file before processing
   */
  static validateFile(file) {
    if (!file) {
      throw new Error('No file provided');
    }

    if (!file.uri) {
      throw new Error('File URI is missing');
    }

    const fileName = file.name || '';
    const validExtensions = ['.csv', '.xlsx', '.xls'];
    const isValidExtension = validExtensions.some(ext => 
      fileName.toLowerCase().endsWith(ext)
    );

    if (!isValidExtension) {
      throw new Error(`Invalid file type. Supported formats: ${validExtensions.join(', ')}`);
    }

    return true;
  }
}

export default FileUploadService;
