/**
 * CSV Import/Export Service
 * Handles CSV data import and export for plants and soil types
 * Supports batch operations and data validation
 */

import Plant, { PLANT_CATEGORIES, PLANTING_METHODS } from '../models/Plant';
import SoilType, { SOIL_ORDERS } from '../models/SoilType';
import PlantRequirement from '../models/PlantRequirement';

export class CSVService {
  constructor() {
    this.delimiter = ',';
    this.encoding = 'utf-8';
  }

  // Parse CSV string to array of objects
  parseCSV(csvString, headers = null) {
    const trimmed = (csvString || '').trim();
    if (!trimmed) return [];
    const lines = trimmed.split('\n');
    if (lines.length === 0) return [];

    // Use provided headers or extract from first line using CSV-aware parsing (supports quoted commas)
    const headerLine = headers || this.parseCSVLine(lines[0]).map(h => h.trim().replace(/"/g, ''));
    const dataLines = headers ? lines : lines.slice(1);

    return dataLines
      .filter(line => line && line.trim().length > 0)
      .map((line, index) => {
        const values = this.parseCSVLine(line);
        const row = {};
        headerLine.forEach((header, i) => {
          row[header] = values[i] !== undefined ? values[i] : '';
        });
        row._rowIndex = index + (headers ? 1 : 2); // For error reporting
        return row;
      });
  }

  // Parse a single CSV line handling quoted values
  parseCSVLine(line) {
    const values = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === this.delimiter && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    
    values.push(current.trim());
    return values;
  }

  // Convert array of objects to CSV string
  arrayToCSV(data, headers = null) {
    if (!data || data.length === 0) return '';

    const actualHeaders = headers || Object.keys(data[0]);
    const csvLines = [actualHeaders.join(this.delimiter)];

    data.forEach(row => {
      const values = actualHeaders.map(header => {
        let value = row[header] || '';
        
        // Handle complex objects
        if (typeof value === 'object' && value !== null) {
          if (Array.isArray(value)) {
            value = value.join('; ');
          } else {
            value = JSON.stringify(value);
          }
        }
        
        // Escape quotes and wrap in quotes if contains delimiter or quotes
        value = String(value);
        if (value.includes(this.delimiter) || value.includes('"') || value.includes('\n')) {
          value = `"${value.replace(/"/g, '""')}"`;
        }
        
        return value;
      });
      
      csvLines.push(values.join(this.delimiter));
    });

    return csvLines.join('\n');
  }

  // Import plants from CSV
  async importPlants(csvString, options = {}) {
    const {
      validateOnly = false,
      skipValidation = false,
      batchSize = 100
    } = options;

    try {
      const rows = this.parseCSV(csvString);
      const results = {
        total: rows.length,
        successful: 0,
        failed: 0,
        errors: [],
        plants: []
      };

      for (let i = 0; i < rows.length; i += batchSize) {
        const batch = rows.slice(i, i + batchSize);
        const batchResults = await this.processPlantsCSVBatch(batch, { validateOnly, skipValidation });
        
        results.successful += batchResults.successful;
        results.failed += batchResults.failed;
        results.errors = results.errors.concat(batchResults.errors);
        results.plants = results.plants.concat(batchResults.plants);
      }

      return results;
    } catch (error) {
      throw new Error(`CSV import failed: ${error.message}`);
    }
  }

  // Process a batch of plant CSV rows
  async processPlantsCSVBatch(rows, options) {
    const results = {
      successful: 0,
      failed: 0,
      errors: [],
      plants: []
    };

    for (const row of rows) {
      try {
        // Normalize headers/values to tolerate alternate spreadsheets
        const normalized = this.normalizePlantRow(row);
        const plant = this.csvRowToPlant(normalized);
        
        if (!options.skipValidation) {
          const validation = plant.validate();
          if (!validation.isValid) {
            results.failed++;
            results.errors.push({
              row: row._rowIndex,
              errors: validation.errors,
              data: row
            });
            continue;
          }
        }

        // Always include parsed objects for UI preview (mirrors soil types flow)
        // Actual saving is handled elsewhere.
        results.plants.push(plant);

        results.successful++;
      } catch (error) {
        results.failed++;
        results.errors.push({
          row: row._rowIndex,
          errors: [error.message],
          data: row
        });
      }
    }

    return results;
  }

  // Convert CSV row to Plant object
  csvRowToPlant(row) {
    const bestSoilTypeSeedling = row['Best Soil Type (Seedling)'] || row['bestSoilTypeSeedling'] || '';
    const bestSoilTypeMature = row['Best Soil Type (Mature)'] || row['bestSoilTypeMature'] || '';
    const imageBase64 = row['Image Base64'] || row['imageBase64'] || '';
    return new Plant({
      commonName: row['Common Name'] || row['commonName'] || '',
      localName: row['Local Name'] || row['localName'] || '',
      scientificName: row['Scientific Name'] || row['scientificName'] || '',
      category: row['Category'] || row['category'] || 'Vegetables',
      
      idealTemperature: this.parseTemperatureRange(
        row['Ideal Temperature'] || row['idealTemperature'] || '21-27°C'
      ),
      
      idealHumidity: this.parseHumidityRange(
        row['Ideal Humidity'] || row['idealHumidity'] || '50-70% RH'
      ),
      
      soilMoisture: this.parseMoistureRange(
        row['Soil Moisture'] || row['soilMoisture'] || '60-80% VWC'
      ),
      
      bestSoilType: row['Best Soil Type'] || row['bestSoilType'] || '',
      bestSoilTypeSeedling,
      bestSoilTypeMature,
      
      soilPH: this.parsePhRange(
        row['Soil pH'] || row['soilPH'] || '6.0-6.8'
      ),
      
      keyNotesAndTips: row['Key Notes & Tips'] || row['keyNotesAndTips'] || '',
      plantingMethod: row['Planting Method'] || row['plantingMethod'] || 'seedling',
      maturityTime: row['Maturity Time'] || row['maturityTime'] || '',
      spacing: row['Spacing'] || row['spacing'] || '',
      
      wateringNeeds: this.mapWateringNeeds(row['Watering Needs'] || row['wateringNeeds'] || 'medium'),
      lightRequirement: this.mapLightRequirement(row['Light Requirement'] || row['lightRequirement'] || 'full sun'),
      
      fertilizer: {
        type: row['Fertilizer Type'] || row['fertilizerType'] || '',
        frequency: row['Fertilizer Frequency'] || row['fertilizerFrequency'] || '',
        notes: row['Fertilizer Notes'] || row['fertilizerNotes'] || ''
      },
      
      growthHabit: row['Growth Habit'] || row['growthHabit'] || '',
      harvestPeriod: row['Harvest Period'] || row['harvestPeriod'] || '',
      expectedYield: row['Yield'] || row['expectedYield'] || '',
      
      commonPests: this.parseArrayField(row['Common Pests'] || row['commonPests'] || ''),
      commonDiseases: this.parseArrayField(row['Common Diseases'] || row['commonDiseases'] || ''),
      companionPlants: this.parseArrayField(row['Companion Plants'] || row['companionPlants'] || ''),
      
      descriptionLinks: this.parseArrayField(row['Description Links'] || row['descriptionLinks'] || ''),
      sampleImages: this.parseArrayField(row['Sample Images'] || row['sampleImages'] || ''),
      imageUrl: row['Image URL'] || row['imageUrl'] || '',
      imageBase64,
      
      tags: this.parseArrayField(row['Tags'] || row['tags'] || '')
    });
  }

  // Import soil types from CSV
  async importSoilTypes(csvString, options = {}) {
    const {
      validateOnly = false,
      skipValidation = false,
      batchSize = 100
    } = options;

    try {
      const rows = this.parseCSV(csvString);
      const results = {
        total: rows.length,
        successful: 0,
        failed: 0,
        errors: [],
        soilTypes: []
      };

      for (let i = 0; i < rows.length; i += batchSize) {
        const batch = rows.slice(i, i + batchSize);
        const batchResults = await this.processSoilTypesCSVBatch(batch, { validateOnly, skipValidation });
        
        results.successful += batchResults.successful;
        results.failed += batchResults.failed;
        results.errors = results.errors.concat(batchResults.errors);
        results.soilTypes = results.soilTypes.concat(batchResults.soilTypes);
      }

      return results;
    } catch (error) {
      throw new Error(`CSV import failed: ${error.message}`);
    }
  }

  // Process a batch of soil type CSV rows
  async processSoilTypesCSVBatch(rows, options) {
    const results = {
      successful: 0,
      failed: 0,
      errors: [],
      soilTypes: []
    };

    for (const row of rows) {
      try {
        const soilType = this.csvRowToSoilType(row);
        
        if (!options.skipValidation) {
          const validation = soilType.validate();
          if (!validation.isValid) {
            results.failed++;
            results.errors.push({
              row: row._rowIndex,
              errors: validation.errors,
              data: row
            });
            continue;
          }
        }

        // Always include parsed objects in results for UI to present/import later
        // (Actual saving to Firestore is handled by the screen, not here.)
        results.soilTypes.push(soilType);

        results.successful++;
      } catch (error) {
        results.failed++;
        results.errors.push({
          row: row._rowIndex,
          errors: [error.message],
          data: row
        });
      }
    }

    return results;
  }

  // Convert CSV row to SoilType object
  csvRowToSoilType(row) {
    return new SoilType({
      name: row['Soil Order'] || row['name'] || '',
      description: row['Description'] || row['description'] || '',
      
      keyFeatures: this.parseArrayField(row['Key Features / Diagnostics'] || row['keyFeatures'] || ''),
      diagnostics: this.parseArrayField(row['Diagnostics'] || row['diagnostics'] || ''),
      
      uses: this.parseArrayField(row['Uses / Limitations'] || row['uses'] || ''),
      limitations: this.parseArrayField(row['Limitations'] || row['limitations'] || ''),
      
      plantsAndCrops: this.parseArrayField(row['Plants / Crops Suited'] || row['plantsAndCrops'] || ''),
      
      texture: this.mapSoilTexture(row['Texture'] || row['texture'] || 'loam'),
      drainage: this.mapDrainageLevel(row['Drainage'] || row['drainage'] || 'good'),
      waterRetention: this.mapWaterRetention(row['Water Retention'] || row['waterRetention'] || 'medium'),
      aeration: this.mapAeration(row['Aeration'] || row['aeration'] || 'good'),
      
      phRange: this.parsePhRange(row['pH Range'] || row['phRange'] || '6.0-7.5'),
      organicMatter: this.mapOrganicMatter(row['Organic Matter'] || row['organicMatter'] || 'medium'),
      salinity: this.mapSalinity(row['Salinity'] || row['salinity'] || 'low'),
      
      climate: this.parseArrayField(row['Climate'] || row['climate'] || ''),
      topography: this.parseArrayField(row['Topography'] || row['topography'] || ''),
      parentMaterial: row['Parent Material'] || row['parentMaterial'] || '',
      
      managementPractices: this.parseArrayField(row['Management Practices'] || row['managementPractices'] || ''),
      amendments: this.parseArrayField(row['Amendments'] || row['amendments'] || ''),
      
      descriptionLinks: this.parseArrayField(row['Description Links'] || row['descriptionLinks'] || ''),
      sampleImages: this.parseArrayField(row['Sample Images'] || row['sampleImages'] || ''),
      imageUrl: row['Image URL'] || row['imageUrl'] || '',
      
      tags: this.parseArrayField(row['Tags'] || row['tags'] || '')
    });
  }

  // Export plants to CSV
  async exportPlants(plants, options = {}) {
    const {
      includeAll = true,
      selectedFields = null
    } = options;

    const headers = selectedFields || [
      'commonName', 'localName', 'scientificName', 'category',
      'idealTemperature', 'idealHumidity', 'soilMoisture',
      'bestSoilType', 'bestSoilTypeSeedling', 'bestSoilTypeMature', 'soilPH', 'keyNotesAndTips',
      'plantingMethod', 'maturityTime', 'spacing',
      'wateringNeeds', 'lightRequirement', 'growthHabit',
      'harvestPeriod', 'expectedYield', 'commonPests', 'commonDiseases',
      'companionPlants', 'descriptionLinks', 'imageUrl', 'imageBase64', 'tags'
    ];

    const csvData = plants.map(plant => {
      const row = {};
      headers.forEach(field => {
        let value = plant[field];
        
        // Handle complex objects
        if (typeof value === 'object' && value !== null) {
          if (Array.isArray(value)) {
            value = value.join('; ');
          } else if (value.min !== undefined && value.max !== undefined) {
            // Handle range objects
            value = `${value.min}-${value.max}${value.unit || ''}`;
          } else {
            value = JSON.stringify(value);
          }
        }
        
        row[field] = value || '';
      });
      return row;
    });

    return this.arrayToCSV(csvData, headers);
  }

  // Export soil types to CSV
  async exportSoilTypes(soilTypes, options = {}) {
    const {
      includeAll = true,
      selectedFields = null
    } = options;

    const headers = selectedFields || [
      'name', 'description', 'keyFeatures', 'diagnostics',
      'uses', 'limitations', 'plantsAndCrops',
      'texture', 'drainage', 'waterRetention', 'aeration',
      'phRange', 'organicMatter', 'salinity',
      'climate', 'topography', 'parentMaterial',
      'managementPractices', 'amendments',
      'descriptionLinks', 'imageUrl', 'tags'
    ];

    const csvData = soilTypes.map(soilType => {
      const row = {};
      headers.forEach(field => {
        let value = soilType[field];
        
        // Handle complex objects
        if (typeof value === 'object' && value !== null) {
          if (Array.isArray(value)) {
            value = value.join('; ');
          } else if (value.min !== undefined && value.max !== undefined) {
            value = `${value.min}-${value.max}`;
          } else {
            value = JSON.stringify(value);
          }
        }
        
        row[field] = value || '';
      });
      return row;
    });

    return this.arrayToCSV(csvData, headers);
  }

  // Helper methods for parsing CSV data
  parseTemperatureRange(tempString) {
    const r = this.extractNumericRange(tempString);
    if (r) return { min: Math.round(r.min), max: Math.round(r.max), unit: 'C' };
    return { min: 21, max: 27, unit: 'C' };
  }

  parseHumidityRange(humidityString) {
    const r = this.extractNumericRange(humidityString);
    if (r) return { min: Math.round(r.min), max: Math.round(r.max), unit: 'RH' };
    return { min: 50, max: 70, unit: 'RH' };
  }

  parseMoistureRange(moistureString) {
    const r = this.extractNumericRange(moistureString);
    if (r) return { min: Math.round(r.min), max: Math.round(r.max), unit: 'VWC' };
    return { min: 60, max: 80, unit: 'VWC' };
  }

  parsePhRange(phString) {
    const r = this.extractNumericRange(phString);
    if (r) return { min: r.min, max: r.max };
    return { min: 6.0, max: 6.8 };
  }

  // Extract first numeric range from arbitrary text, supports '-' and '–'
  extractNumericRange(text) {
    if (!text) return null;
    const s = String(text).replace(/,/g, '.');
    const re = /(\d+(?:\.\d+)?)\s*[\-–]\s*(\d+(?:\.\d+)?)/;
    const m = s.match(re);
    if (m) {
      return { min: parseFloat(m[1]), max: parseFloat(m[2]) };
    }
    return null;
  }

  // Normalize alternative headers and values for plants
  normalizePlantRow(row) {
    const out = { ...row };
    const lowerMap = {};
    Object.keys(row).forEach(k => { lowerMap[k.trim().toLowerCase()] = k; });

    // 1) Plant (Common & Local Name) → Common Name + Local Name
    const comboKey = lowerMap['plant (common & local name)'];
    if (comboKey && !out['Common Name'] && !out['Local Name']) {
      const v = String(row[comboKey] || '');
      // Split "Common (Local)" pattern
      const m = v.match(/^\s*(.+?)\s*\((.+)\)\s*$/);
      if (m) {
        out['Common Name'] = m[1].trim();
        out['Local Name'] = m[2].trim();
      } else {
        out['Common Name'] = v.trim();
      }
    }

    // 2) Soil Moisture (% Volumetric Water Content, VWC) → Soil Moisture
    const moistureAlt = lowerMap['soil moisture (% volumetric water content, vwc)'];
    if (moistureAlt && !out['Soil Moisture']) {
      out['Soil Moisture'] = row[moistureAlt];
    }

    // 3) Best Soil Type (Seedling —/-> Harvest) → both Seedling and Mature
    let harvestKey = lowerMap['best soil type (seedling — harvest)']
      || lowerMap['best soil type (seedling - harvest)']
      || lowerMap['best soil type (seedling → harvest)']
      || lowerMap['best soil type (seedling -> harvest)'];
    if (!harvestKey) {
      // Fuzzy find any header that contains both tokens (handles extra spaces/characters)
      const keys = Object.keys(lowerMap);
      const found = keys.find(k => k.startsWith('best soil type (seedling') && k.includes('harvest'));
      if (found) harvestKey = lowerMap[found];
    }
    if (harvestKey) {
      if (!out['Best Soil Type (Seedling)']) out['Best Soil Type (Seedling)'] = row[harvestKey];
      if (!out['Best Soil Type (Mature)']) out['Best Soil Type (Mature)'] = row[harvestKey];
    }

    // Defaults if missing
    if (!out['Light Requirement'] && !out['lightRequirement']) out['Light Requirement'] = 'full sun';
    if (!out['Watering Needs'] && !out['wateringNeeds']) out['Watering Needs'] = 'medium';
    if (!out['Category'] && !out['category']) out['Category'] = 'Vegetables';

    return out;
  }

  parseArrayField(fieldString) {
    if (!fieldString || fieldString.trim() === '') return [];
    return fieldString.split(';').map(item => item.trim()).filter(item => item.length > 0);
  }

  mapWateringNeeds(value) {
    const mapping = {
      'low': 'low',
      'medium': 'medium',
      'high': 'high',
      'drought tolerant': 'low',
      'regular': 'medium',
      'frequent': 'high'
    };
    return mapping[value.toLowerCase()] || 'medium';
  }

  mapLightRequirement(value) {
    const mapping = {
      'full sun': 'full-sun',
      'full-sun': 'full-sun',
      'partial shade': 'partial-shade',
      'partial-shade': 'partial-shade',
      'shade': 'shade',
      'low light': 'shade'
    };
    return mapping[value.toLowerCase()] || 'full-sun';
  }

  mapSoilTexture(value) {
    const mapping = {
      'clay': 'clay',
      'sandy': 'sandy',
      'silt': 'silt',
      'loam': 'loam',
      'rocky': 'rocky'
    };
    return mapping[value.toLowerCase()] || 'loam';
  }

  mapDrainageLevel(value) {
    const mapping = {
      'poor': 'poor',
      'fair': 'fair',
      'good': 'good',
      'excellent': 'excellent'
    };
    return mapping[value.toLowerCase()] || 'good';
  }

  mapWaterRetention(value) {
    const mapping = {
      'low': 'low',
      'medium': 'medium',
      'high': 'high'
    };
    return mapping[value.toLowerCase()] || 'medium';
  }

  mapAeration(value) {
    const mapping = {
      'poor': 'poor',
      'fair': 'fair',
      'good': 'good',
      'excellent': 'excellent'
    };
    return mapping[value.toLowerCase()] || 'good';
  }

  mapOrganicMatter(value) {
    const mapping = {
      'low': 'low',
      'medium': 'medium',
      'high': 'high'
    };
    return mapping[value.toLowerCase()] || 'medium';
  }

  mapSalinity(value) {
    const mapping = {
      'low': 'low',
      'medium': 'medium',
      'high': 'high'
    };
    return mapping[value.toLowerCase()] || 'low';
  }
}

// Export singleton instance
export const csvService = new CSVService();
export default csvService;
