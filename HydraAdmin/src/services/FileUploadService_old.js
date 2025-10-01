import { Platform, Alert } from 'react-native';
import XLSX from 'xlsx';
import Papa from 'papaparse';
import RNFS from 'react-native-fs';
import DocumentPicker from 'react-native-document-picker';

class FileUploadService {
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
      return this.handleFileError(error);
    }
  }

  /**
   * Simplified file picker for both platforms
   */
  static async pickFileAndroid() {
    try {
      // Use the correct Document Picker API
      const result = await DocumentPicker.pick({
        type: [DocumentPicker.types.allFiles],
        allowMultiSelection: false,
      });

      if (result && result.length > 0) {
        const file = result[0];
        return await this.processSelectedFile(file);
      } else {
        throw new Error('No file selected');
      }
    } catch (error) {
      if (DocumentPicker.isCancel(error)) {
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
      const fileUri = file.uri;

      if (!fileUri) {
        throw new Error('File URI is missing');
      }

      if (fileName.toLowerCase().endsWith('.csv')) {
        return await this.processCSVFile(fileUri);
      } else if (fileName.toLowerCase().endsWith('.xlsx') || fileName.toLowerCase().endsWith('.xls')) {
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
   * Process CSV file
   */
  static async processCSVFile(fileUri) {
    try {
      // Read file content
      const fileContent = await RNFS.readFile(fileUri, 'utf8');
      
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
      // Read file as base64
      const base64Content = await RNFS.readFile(fileUri, 'base64');
      
      // Convert base64 to binary string
      const binaryString = atob(base64Content);
      const bytes = new Uint8Array(binaryString.length);
      
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      // Read workbook
      const workbook = XLSX.read(bytes.buffer, { type: 'array' });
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
    return data
      .map((row, index) => {
        try {
          // Flexible column name mapping
          const soilOrder = row['soil order'] || row['soil_order'] || row.name || row.soil_name || row.type || '';
          
          if (!soilOrder.trim()) {
            console.warn(`Skipping row ${index + 1}: Missing soil order`);
            return null;
          }

          return {
            name: soilOrder,
            description: row.description || `${soilOrder} soil type`,
            keyFeatures: this.parseArrayField(row['key features'] || row['key_features'] || row.features || ''),
            uses: this.parseArrayField(row.uses || row.application || ''),
            limitations: this.parseArrayField(row.limitations || row.constraints || ''),
            suitablePlants: this.parseArrayField(row['suitable plants'] || row['suitable_plants'] || row.plants || ''),
            suitableCrops: this.parseArrayField(row['suitable crops'] || row['suitable_crops'] || row.crops || ''),
            texture: row.texture || 'Loam',
            drainage: row.drainage || 'Well-drained',
            phRange: row['ph range'] || row.ph || '6.0-7.0',
            organicMatter: row['organic matter'] || row.organic || 'Medium',
            fertility: row.fertility || 'Medium',
            references: this.parseArrayField(row.references || row.links || ''),
            imageUrl: row['image url'] || row.image || '',
            soilOrder: soilOrder,
            createdAt: new Date(),
            updatedAt: new Date()
          };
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
          {
            text: 'Create & Load Test File',
            onPress: async () => {
              try {
                await this.createTestFileForEmulator(resolve, reject);
              } catch (error) {
                reject(error);
              }
            }
          },
          {
            text: 'CSV Sample Data',
            onPress: () => {
              const sampleData = this.generateSampleCSVData();
              resolve(sampleData);
            }
          },
          {
            text: 'XLSX Sample Data',
            onPress: () => {
              const sampleData = this.generateSampleXLSXData();
              resolve(sampleData);
            }
          },
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => reject(new Error('User cancelled'))
          }
        ]
      );
    });
  }

  /**
   * Try multiple possible download paths, prioritizing real device storage
   */
  static async tryMultiplePaths(paths, resolve, reject) {
    let foundPaths = [];
    
    for (const path of paths) {
      try {
        const exists = await RNFS.exists(path);
        if (exists) {
          const isPrimary = path.includes('ExternalStorageDirectoryPath') || path.includes('DownloadDirectoryPath');
          const isDevice = path.includes('/sdcard/') || path.includes('/storage/sdcard') || path.includes('/storage/extSdCard/');
          
          let storageType = 'device';
          if (isPrimary) storageType = 'primary';
          
          foundPaths.push({ path, storageType });
          console.log(`[HYDRA-ADMIN] Found ${storageType} storage path: ${path}`);
        }
      } catch (error) {
        console.log(`[HYDRA-ADMIN] Path ${path} not accessible:`, error.message);
        continue;
      }
    }
    
    if (foundPaths.length === 0) {
      // If no paths work, fall back to manual entry
      Alert.alert(
        'Path Not Found',
        'Could not access Downloads folder automatically. Please enter the file path manually.',
        [
          { text: 'Enter Path', onPress: () => this.enterFilePath(resolve, reject) },
          { text: 'Use Sample', onPress: () => resolve(this.generateSampleCSVData()) },
          { text: 'Cancel', style: 'cancel', onPress: () => reject(new Error('User cancelled')) }
        ]
      );
      return;
    }
    
    // Sort to prioritize primary device storage over other device storage
    foundPaths.sort((a, b) => {
      if (a.storageType === 'primary' && b.storageType !== 'primary') return -1;
      if (b.storageType === 'primary' && a.storageType !== 'primary') return 1;
      return 0;
    });
    
    // Always use the first primary storage path if available, otherwise use the first path
    const preferredPath = foundPaths.find(p => p.storageType === 'primary') || foundPaths[0];
    
    if (foundPaths.length === 1) {
      // Only one path found, use it directly
      await this.browseFiles(preferredPath.path, resolve, reject);
    } else {
      // Multiple paths found, use the preferred one but show user what we're using
      Alert.alert(
        'Storage Location',
        `Using ${preferredPath.storageType} storage: ${preferredPath.path}\n\nTap OK to browse files or Manual to enter path.`,
        [
          {
            text: 'Browse Files',
            onPress: () => this.browseFiles(preferredPath.path, resolve, reject)
          },
          {
            text: 'Manual Path',
            onPress: () => this.enterFilePath(resolve, reject)
          },
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => reject(new Error('User cancelled'))
          }
        ]
      );
    }
  }

  /**
   * Browse files in a directory
   */
  static async browseFiles(directoryPath, resolve, reject) {
    try {
      // Check if directory exists first
      const dirExists = await RNFS.exists(directoryPath);
      if (!dirExists) {
        Alert.alert(
          'Directory Not Found', 
          `Directory ${directoryPath} does not exist. Please try entering the file path manually.`,
          [
            { text: 'Enter Path', onPress: () => this.enterFilePath(resolve, reject) },
            { text: 'Cancel', style: 'cancel', onPress: () => reject(new Error('User cancelled')) }
          ]
        );
        return;
      }

      const files = await RNFS.readDir(directoryPath);
      const csvXlsxFiles = files.filter(file => 
        file.isFile() && (
          file.name.toLowerCase().endsWith('.csv') || 
          file.name.toLowerCase().endsWith('.xlsx') ||
          file.name.toLowerCase().endsWith('.xls')
        )
      );

      if (csvXlsxFiles.length === 0) {
        Alert.alert(
          'No Files Found', 
          `No CSV or XLSX files found in ${directoryPath}.\n\nTry:\n• Placing your file in Downloads folder\n• Using "Enter Path" option\n• Using sample data for testing`,
          [
            { text: 'Enter Path', onPress: () => this.enterFilePath(resolve, reject) },
            { text: 'Use Sample', onPress: () => resolve(this.generateSampleCSVData()) },
            { text: 'Cancel', style: 'cancel', onPress: () => reject(new Error('User cancelled')) }
          ]
        );
        return;
      }

      // Show file selection dialog
      const fileOptions = csvXlsxFiles.slice(0, 5).map(file => ({
        text: `${file.name} (${Math.round(file.size / 1024)}KB)`,
        onPress: () => this.processSelectedFile(file.path, resolve, reject)
      }));

      if (csvXlsxFiles.length > 5) {
        fileOptions.push({
          text: `... and ${csvXlsxFiles.length - 5} more files`,
          onPress: () => this.enterFilePath(resolve, reject)
        });
      }

      fileOptions.push({
        text: 'Enter Path Manually',
        onPress: () => this.enterFilePath(resolve, reject)
      });

      fileOptions.push({
        text: 'Cancel',
        style: 'cancel',
        onPress: () => reject(new Error('User cancelled'))
      });

      Alert.alert(
        'Select File',
        `Found ${csvXlsxFiles.length} compatible files in:\n${directoryPath}`,
        fileOptions
      );

    } catch (error) {
      console.error('[HYDRA-ADMIN] Directory browse error:', error);
      Alert.alert(
        'Access Error', 
        `Could not access directory: ${error.message}\n\nPlease try entering the file path manually.`,
        [
          { text: 'Enter Path', onPress: () => this.enterFilePath(resolve, reject) },
          { text: 'Use Sample', onPress: () => resolve(this.generateSampleCSVData()) },
          { text: 'Cancel', style: 'cancel', onPress: () => reject(new Error('User cancelled')) }
        ]
      );
    }
  }

  /**
   * Enter file path manually
   */
  static enterFilePath(resolve, reject) {
    Alert.prompt(
      'Enter File Path',
      'Enter the full path to your CSV or XLSX file:\n\nExample: /storage/emulated/0/Download/soil_types.csv',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => reject(new Error('User cancelled'))
        },
        {
          text: 'Load File',
          onPress: async (filePath) => {
            if (!filePath || !filePath.trim()) {
              Alert.alert('Error', 'Please enter a file path');
              return;
            }
            
            try {
              await this.processSelectedFile(filePath.trim(), resolve, reject);
            } catch (error) {
              Alert.alert('Error', `Failed to load file: ${error.message}`);
              reject(error);
            }
          }
        }
      ],
      'plain-text',
      '/storage/emulated/0/Download/soil_types.csv'
    );
  }

  /**
   * Process file selected from document picker
   */
  static async processSelectedDocumentPickerFile(file, resolve, reject) {
    try {
      console.log('[HYDRA-ADMIN] Processing document picker file:', file);
      
      // Read file content using the URI from document picker
      let fileContent;
      if (file.name.toLowerCase().endsWith('.csv')) {
        fileContent = await RNFS.readFile(file.uri, 'utf8');
        const soilTypes = await this.parseCSV(fileContent);
        resolve(soilTypes);
      } else if (file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls')) {
        // For XLSX, read as base64 and convert
        const base64Content = await RNFS.readFile(file.uri, 'base64');
        const buffer = Buffer.from(base64Content, 'base64');
        const soilTypes = this.parseXLSX(buffer);
        resolve(soilTypes);
      } else {
        reject(new Error('Unsupported file format. Please select a CSV or XLSX file.'));
      }

    } catch (error) {
      console.error('[HYDRA-ADMIN] Document picker file processing error:', error);
      Alert.alert('File Error', `Could not process file: ${error.message}`);
      reject(error);
    }
  }

  /**
   * Process the selected file (legacy method for manual paths)
   */
  static async processSelectedFile(filePath, resolve, reject) {
    try {
      // Check if file exists
      const fileExists = await RNFS.exists(filePath);
      if (!fileExists) {
        Alert.alert('File Not Found', 'The specified file does not exist.');
        reject(new Error('File not found'));
        return;
      }

      // Read file content
      const fileContent = await RNFS.readFile(filePath, 'utf8');
      
      // Determine file type and parse
      if (filePath.toLowerCase().endsWith('.csv')) {
        const soilTypes = await this.parseCSV(fileContent);
        resolve(soilTypes);
      } else if (filePath.toLowerCase().endsWith('.xlsx') || filePath.toLowerCase().endsWith('.xls')) {
        // For XLSX, we need to read as base64 and convert
        const base64Content = await RNFS.readFile(filePath, 'base64');
        const buffer = Buffer.from(base64Content, 'base64');
        const soilTypes = this.parseXLSX(buffer);
        resolve(soilTypes);
      } else {
        reject(new Error('Unsupported file format. Please select a CSV or XLSX file.'));
      }

    } catch (error) {
      console.error('[HYDRA-ADMIN] File processing error:', error);
      Alert.alert('File Error', `Could not process file: ${error.message}`);
      reject(error);
    }
  }

  /**
   * iOS file picker
   */
  static async pickFileIOS() {
    // Use the same document picker approach for iOS
    return this.pickFileAndroid();
  }

  /**
   * Parse CSV content
   */
  static parseCSV(csvContent) {
    return new Promise((resolve, reject) => {
      Papa.parse(csvContent, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (header) => header.trim().toLowerCase(),
        complete: (results) => {
          if (results.errors.length > 0) {
            reject(new Error(`CSV parsing error: ${results.errors[0].message}`));
            return;
          }
          
          const soilTypes = this.transformCSVToSoilTypes(results.data);
          resolve(soilTypes);
        },
        error: (error) => {
          reject(new Error(`CSV parsing failed: ${error.message}`));
        }
      });
    });
  }

  /**
   * Parse XLSX content
   */
  static parseXLSX(fileBuffer) {
    try {
      const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      const jsonData = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: ''
      });
      
      if (jsonData.length < 2) {
        throw new Error('XLSX file must contain at least a header row and one data row');
      }
      
      // Convert to CSV-like format for consistent processing
      const headers = jsonData[0].map(h => String(h).trim().toLowerCase());
      const rows = jsonData.slice(1).map(row => {
        const obj = {};
        headers.forEach((header, index) => {
          obj[header] = row[index] || '';
        });
        return obj;
      });
      
      const soilTypes = this.transformCSVToSoilTypes(rows);
      return soilTypes;
    } catch (error) {
      throw new Error(`XLSX parsing failed: ${error.message}`);
    }
  }

  /**
   * Transform parsed data to soil type objects
   * Maps from your specific column format to our data structure
   */
  static transformCSVToSoilTypes(data) {
    const soilTypes = [];
    
    data.forEach((row, index) => {
      try {
        // Map your column names to our structure
        const soilOrder = row['Soil Order'] || row['soil_order'] || row.name || row.soil_name || '';
        const keyFeatures = row['Key Features / Diagnostics'] || row['key_features'] || row.features || '';
        const usesLimitations = row['Uses / Limitations'] || row['uses_limitations'] || '';
        const plantsCrops = row['Plants / Crops Suited'] || row['plants_crops_suited'] || row.suitable_plants || '';
        const descriptionLinks = row['Description Links'] || row['description_link'] || row.references || '';
        const sampleImage = row['Sample Image'] || row['sample_image'] || row.imageUrl || '';

        // Create structured JSON object
        const soilType = {
          name: soilOrder,
          description: `${soilOrder} soil type with specific characteristics and agricultural applications.`,
          
          // Parse key features and diagnostics
          keyFeatures: this.parseArrayField(keyFeatures),
          
          // Split uses and limitations
          uses: this.extractUses(usesLimitations),
          limitations: this.extractLimitations(usesLimitations),
          
          // Parse suitable plants and crops
          suitablePlants: this.parseArrayField(plantsCrops),
          suitableCrops: this.parseArrayField(plantsCrops),
          
          // Physical properties (defaults for now, can be enhanced)
          texture: this.inferTexture(soilOrder),
          drainage: this.inferDrainage(soilOrder),
          phRange: this.inferPHRange(soilOrder),
          organicMatter: this.inferOrganicMatter(soilOrder),
          fertility: this.inferFertility(soilOrder),
          
          // Reference information
          references: this.parseArrayField(descriptionLinks),
          imageUrl: sampleImage,
          
          // Metadata
          soilOrder: soilOrder,
          createdAt: new Date(),
          updatedAt: new Date()
        };

        // Validate required fields
        if (!soilType.name.trim()) {
          console.warn(`[HYDRA-ADMIN] Skipping row ${index + 1}: Missing soil order`);
          return;
        }

        soilTypes.push(soilType);
      } catch (error) {
        console.warn(`[HYDRA-ADMIN] Error processing row ${index + 1}:`, error.message);
      }
    });

    return soilTypes;
  }

  /**
   * Extract uses from combined uses/limitations field
   */
  static extractUses(usesLimitations) {
    if (!usesLimitations) return [];
    
    // Split by common separators and look for positive terms
    const parts = usesLimitations.split(/[;,]/).map(part => part.trim());
    const uses = parts.filter(part => 
      part.toLowerCase().includes('good for') ||
      part.toLowerCase().includes('suitable for') ||
      part.toLowerCase().includes('agriculture') ||
      part.toLowerCase().includes('crops') ||
      part.toLowerCase().includes('farming') ||
      (!part.toLowerCase().includes('needs') && 
       !part.toLowerCase().includes('issues') && 
       !part.toLowerCase().includes('risk') &&
       !part.toLowerCase().includes('control') &&
       part.length > 5)
    );
    
    return uses.length > 0 ? uses : [usesLimitations];
  }

  /**
   * Extract limitations from combined uses/limitations field
   */
  static extractLimitations(usesLimitations) {
    if (!usesLimitations) return [];
    
    // Split by common separators and look for limitation terms
    const parts = usesLimitations.split(/[;,]/).map(part => part.trim());
    const limitations = parts.filter(part => 
      part.toLowerCase().includes('needs') ||
      part.toLowerCase().includes('issues') ||
      part.toLowerCase().includes('risk') ||
      part.toLowerCase().includes('control') ||
      part.toLowerCase().includes('erosion') ||
      part.toLowerCase().includes('acidity') ||
      part.toLowerCase().includes('fixation')
    );
    
    return limitations;
  }

  /**
   * Infer soil texture from soil order
   */
  static inferTexture(soilOrder) {
    const textureMap = {
      'Alfisols': 'Clay loam',
      'Andisols': 'Loam',
      'Aridisols': 'Sandy loam',
      'Entisols': 'Variable',
      'Gelisols': 'Variable',
      'Histosols': 'Organic',
      'Inceptisols': 'Loam',
      'Mollisols': 'Loam',
      'Oxisols': 'Clay',
      'Spodosols': 'Sandy',
      'Ultisols': 'Clay loam',
      'Vertisols': 'Heavy clay'
    };
    return textureMap[soilOrder] || 'Loam';
  }

  /**
   * Infer drainage from soil order
   */
  static inferDrainage(soilOrder) {
    const drainageMap = {
      'Alfisols': 'Well-drained',
      'Andisols': 'Well-drained',
      'Aridisols': 'Well-drained',
      'Entisols': 'Variable',
      'Gelisols': 'Poor',
      'Histosols': 'Poor',
      'Inceptisols': 'Moderately well-drained',
      'Mollisols': 'Well-drained',
      'Oxisols': 'Well-drained',
      'Spodosols': 'Excessively drained',
      'Ultisols': 'Well-drained',
      'Vertisols': 'Poor to moderate'
    };
    return drainageMap[soilOrder] || 'Well-drained';
  }

  /**
   * Infer pH range from soil order
   */
  static inferPHRange(soilOrder) {
    const phMap = {
      'Alfisols': '5.5-7.0',
      'Andisols': '5.0-6.5',
      'Aridisols': '7.0-8.5',
      'Entisols': '6.0-7.5',
      'Gelisols': '4.5-6.0',
      'Histosols': '3.5-5.5',
      'Inceptisols': '5.5-7.0',
      'Mollisols': '6.0-7.5',
      'Oxisols': '4.0-5.5',
      'Spodosols': '3.5-5.0',
      'Ultisols': '4.5-6.0',
      'Vertisols': '6.5-8.5'
    };
    return phMap[soilOrder] || '6.0-7.0';
  }

  /**
   * Infer organic matter level from soil order
   */
  static inferOrganicMatter(soilOrder) {
    const organicMap = {
      'Alfisols': 'Medium',
      'Andisols': 'High',
      'Aridisols': 'Low',
      'Entisols': 'Variable',
      'Gelisols': 'High',
      'Histosols': 'Very High',
      'Inceptisols': 'Medium',
      'Mollisols': 'High',
      'Oxisols': 'Low',
      'Spodosols': 'Variable',
      'Ultisols': 'Low',
      'Vertisols': 'Medium'
    };
    return organicMap[soilOrder] || 'Medium';
  }

  /**
   * Infer fertility level from soil order
   */
  static inferFertility(soilOrder) {
    const fertilityMap = {
      'Alfisols': 'Medium to High',
      'Andisols': 'High',
      'Aridisols': 'Low to Medium',
      'Entisols': 'Variable',
      'Gelisols': 'Low',
      'Histosols': 'Variable',
      'Inceptisols': 'Medium',
      'Mollisols': 'Very High',
      'Oxisols': 'Low',
      'Spodosols': 'Low',
      'Ultisols': 'Low to Medium',
      'Vertisols': 'Medium to High'
    };
    return fertilityMap[soilOrder] || 'Medium';
  }

  /**
   * Parse comma-separated or semicolon-separated array fields
   */
  static parseArrayField(value) {
    if (!value || typeof value !== 'string') return [];
    
    return value
      .split(/[,;]/)
      .map(item => item.trim())
      .filter(item => item.length > 0);
  }

  /**
   * Generate sample CSV data for demo
   */
  static generateSampleCSVData() {
    const csvContent = `name,description,key_features,uses,limitations,suitable_plants,suitable_crops,texture,drainage,ph_range,organic_matter,fertility,references
Mollisols,Dark fertile soils with thick organic surface layer,"High organic matter;Excellent structure;High fertility","Agriculture;Grasslands;Food production","Limited in arid regions;Erosion susceptible","Corn;Soybeans;Wheat;Prairie grasses","Corn;Wheat;Soybeans;Barley","Loam to clay loam",Well-drained,6.0-7.5,High,Very High,"https://www.nrcs.usda.gov/mollisols"
Vertisols,Clay-rich soils that shrink and swell with moisture,"High clay content;Shrink-swell behavior;Deep cracks","Cotton;Rice;Sugarcane","Difficult to work;Poor drainage","Cotton;Rice;Sugarcane","Cotton;Rice;Sorghum;Sugarcane","Heavy clay",Poor to moderate,6.5-8.5,Moderate,Moderate,"https://www.nrcs.usda.gov/vertisols"`;
    
    return this.parseCSV(csvContent);
  }

  /**
   * Generate sample XLSX data for demo
   */
  static generateSampleXLSXData() {
    const sampleData = [
      {
        name: 'Oxisols',
        description: 'Highly weathered tropical soils with low fertility',
        key_features: 'Low fertility;High aluminum;Acidic;Well-weathered',
        uses: 'Tropical agriculture;Forestry;Pasture',
        limitations: 'Low fertility;High acidity;Aluminum toxicity',
        suitable_plants: 'Cassava;Yam;Oil palm;Rubber trees',
        suitable_crops: 'Cassava;Sweet potato;Pineapple',
        texture: 'Clay',
        drainage: 'Well-drained',
        ph_range: '4.0-5.5',
        organic_matter: 'Low',
        fertility: 'Low',
        references: 'https://www.nrcs.usda.gov/oxisols'
      },
      {
        name: 'Spodosols',
        description: 'Acidic soils with distinct subsurface accumulation layers',
        key_features: 'Acidic;Spodic horizon;Low fertility;Sandy texture',
        uses: 'Forestry;Blueberry cultivation;Recreation',
        limitations: 'Very acidic;Low fertility;Drought prone',
        suitable_plants: 'Pine trees;Blueberries;Cranberries;Ferns',
        suitable_crops: 'Blueberries;Cranberries;Potatoes',
        texture: 'Sandy',
        drainage: 'Well to excessively drained',
        ph_range: '3.5-5.0',
        organic_matter: 'Variable',
        fertility: 'Low',
        references: 'https://www.nrcs.usda.gov/spodosols'
      }
    ];

    return Promise.resolve(this.transformCSVToSoilTypes(sampleData));
  }

  /**
   * Get expected CSV template headers matching your file format
   */
  static getCSVTemplate() {
    return [
      'Soil Order',
      'Key Features / Diagnostics',
      'Uses / Limitations',
      'Plants / Crops Suited',
      'Description Links',
      'Sample Image'
    ];
  }

  /**
   * Generate CSV template content matching your format
   */
  static generateCSVTemplate() {
    const headers = this.getCSVTemplate();
    const sampleRows = [
      [
        'Alfisols',
        'Argillic or kandic subsoil; moderate base saturation; less weathered than Ultisols.',
        'Good for agriculture if managed; needs inputs for acidity / erosion control.',
        'Vegetables, fruit trees (mango, citrus), upland rice, corn, legumes.',
        'https://www.uidaho.edu/agricultural-life-sciences/soil-orders/alfisols',
        'alfisols.jpg'
      ],
      [
        'Andisols',
        'Volcanic ash / pyroclastic parent material; often fertile; good water retention; can have acidic properties.',
        'Very good for specialty crops; P fixation issues; erosion risk on slopes.',
        'Coffee, high-value fruit, vegetables, ornamentals.',
        'https://www.uidaho.edu/agricultural-life-sciences/soil-orders/andisols',
        'andisols.webp'
      ]
    ];

    let csvContent = headers.join(',') + '\n';
    sampleRows.forEach(row => {
      csvContent += row.map(cell => `"${cell}"`).join(',') + '\n';
    });

    return csvContent;
  }

  /**
   * Create test file in emulator for testing file upload
   */
  static async createTestFileForEmulator(resolve, reject) {
    try {
      Alert.alert(
        'Create Test File',
        'This will create a test CSV file in the app directory for emulator testing.',
        [
          {
            text: 'Create CSV File',
            onPress: async () => {
              try {
                const csvContent = this.generateCSVTemplate();
                const filePath = `${RNFS.DocumentDirectoryPath}/test_soil_types.csv`;
                
                await RNFS.writeFile(filePath, csvContent, 'utf8');
                
                Alert.alert(
                  'File Created',
                  `Test file created at:\n${filePath}\n\nNow loading the file...`,
                  [
                    {
                      text: 'Load File',
                      onPress: () => this.processSelectedFile(filePath, resolve, reject)
                    }
                  ]
                );
              } catch (error) {
                Alert.alert('Error', `Failed to create test file: ${error.message}`);
                reject(error);
              }
            }
          },
          {
            text: 'Create XLSX File',
            onPress: async () => {
              try {
                // Create XLSX file using the xlsx library
                const wb = XLSX.utils.book_new();
                const wsData = [
                  ['Soil Order', 'Key Features / Diagnostics', 'Uses / Limitations', 'Plants / Crops Suited', 'Description Links', 'Sample Image'],
                  ['Alfisols', 'Argillic or kandic subsoil; moderate base saturation; less weathered than Ultisols.', 'Good for agriculture if managed; needs inputs for acidity / erosion control.', 'Vegetables, fruit trees (mango, citrus), upland rice, corn, legumes.', 'https://www.uidaho.edu/agricultural-life-sciences/soil-orders/alfisols', 'alfisols.jpg'],
                  ['Andisols', 'Volcanic ash / pyroclastic parent material; often fertile; good water retention; can have acidic properties.', 'Very good for specialty crops; P fixation issues; erosion risk on slopes.', 'Coffee, high-value fruit, vegetables, ornamentals.', 'https://www.uidaho.edu/agricultural-life-sciences/soil-orders/andisols', 'andisols.webp'],
                  ['Mollisols', 'Dark, fertile soils with thick organic surface layer; high base saturation.', 'Excellent for agriculture; world\'s most productive soils; erosion risk if not managed.', 'Corn, wheat, soybeans, prairie grasses, most crops.', 'https://www.uidaho.edu/agricultural-life-sciences/soil-orders/mollisols', 'mollisols.jpg']
                ];
                
                const ws = XLSX.utils.aoa_to_sheet(wsData);
                XLSX.utils.book_append_sheet(wb, ws, 'Soil Types');
                
                const xlsxBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
                const base64Data = xlsxBuffer.toString('base64');
                const filePath = `${RNFS.DocumentDirectoryPath}/test_soil_types.xlsx`;
                
                await RNFS.writeFile(filePath, base64Data, 'base64');
                
                Alert.alert(
                  'File Created',
                  `Test XLSX file created at:\n${filePath}\n\nNow loading the file...`,
                  [
                    {
                      text: 'Load File',
                      onPress: () => this.processSelectedFile(filePath, resolve, reject)
                    }
                  ]
                );
              } catch (error) {
                Alert.alert('Error', `Failed to create test XLSX file: ${error.message}`);
                reject(error);
              }
            }
          },
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => reject(new Error('User cancelled'))
          }
        ]
      );
    } catch (error) {
      reject(error);
    }
  }
}

export default FileUploadService;
