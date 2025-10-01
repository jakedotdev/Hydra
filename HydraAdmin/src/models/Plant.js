/**
 * Plant Model
 * Represents a plant with all its characteristics and requirements
 * Based on agricultural data structure with temperature, humidity, soil requirements
 */

export class Plant {
  constructor({
    id = null,
    commonName = '', // e.g., "Tomato"
    localName = '', // e.g., "Kamatis"
    scientificName = '',
    category = '', // Vegetables, Herbs, Fruits, etc.
    
    // Environmental Requirements
    idealTemperature = { min: 21, max: 27, unit: 'C' }, // Temperature range in Celsius
    idealHumidity = { min: 50, max: 70, unit: 'RH' }, // Relative Humidity percentage
    soilMoisture = { min: 60, max: 80, unit: 'VWC' }, // Volumetric Water Content percentage
    
    // Soil Requirements
    bestSoilType = '', // legacy combined text (kept for backward compatibility)
    bestSoilTypeSeedling = '', // e.g., "fine, well-drained mix"
    bestSoilTypeMature = '', // e.g., "sandy loam, rich in organic matter"
    soilPH = { min: 6.0, max: 6.8 }, // pH range
    
    // Growing Information
    keyNotesAndTips = '', // Detailed growing notes and tips
    plantingMethod = 'seedling', // seedling, direct seed, etc.
    maturityTime = '', // e.g., "60-90 days"
    spacing = '', // Plant spacing requirements
    
    // Care Requirements
    wateringNeeds = 'medium', // low, medium, high
    lightRequirement = 'full-sun', // full-sun, partial-shade, shade
    fertilizer = {
      type: '', // organic, synthetic, both
      frequency: '', // weekly, monthly, seasonal
      notes: '' // specific fertilizer notes
    },
    
    // Growth Characteristics
    growthHabit = '', // bush, vine, tree, etc.
    harvestPeriod = '', // when to harvest
    expectedYield = '', // expected expectedYield
    
    // Additional Information
    commonPests = [], // Array of common pests
    commonDiseases = [], // Array of common diseases
    companionPlants = [], // Plants that grow well together
    incompatiblePlants = [], // Plants that don't grow well together
    
    // Care Tips by Season
    seasonalCare = {
      spring: [],
      summer: [],
      autumn: [],
      winter: []
    },
    
    // Media and Documentation
    imageUrl = '',
    imageBase64 = '',
    descriptionLinks = [], // Array of reference links
    sampleImages = [], // Array of sample image URLs
    
    // Administrative
    tags = [], // searchable tags
    isActive = true,
    createdAt = new Date().toISOString(),
    updatedAt = new Date().toISOString(),
    createdBy = '',
    updatedBy = ''
  } = {}) {
    this.id = id;
    this.commonName = commonName;
    this.localName = localName;
    this.scientificName = scientificName;
    this.category = category;
    this.idealTemperature = idealTemperature;
    this.idealHumidity = idealHumidity;
    this.soilMoisture = soilMoisture;
    this.bestSoilType = bestSoilType;
    this.bestSoilTypeSeedling = bestSoilTypeSeedling;
    this.bestSoilTypeMature = bestSoilTypeMature;
    this.soilPH = soilPH;
    this.keyNotesAndTips = keyNotesAndTips;
    this.plantingMethod = plantingMethod;
    this.maturityTime = maturityTime;
    this.spacing = spacing;
    this.wateringNeeds = wateringNeeds;
    this.lightRequirement = lightRequirement;
    this.fertilizer = fertilizer;
    this.growthHabit = growthHabit;
    this.harvestPeriod = harvestPeriod;
    this.expectedYield = expectedYield;
    this.commonPests = commonPests;
    this.commonDiseases = commonDiseases;
    this.companionPlants = companionPlants;
    this.incompatiblePlants = incompatiblePlants;
    this.seasonalCare = seasonalCare;
    this.imageUrl = imageUrl;
    this.imageBase64 = imageBase64;
    this.descriptionLinks = descriptionLinks;
    this.sampleImages = sampleImages;
    this.tags = tags;
    this.isActive = isActive;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    this.createdBy = createdBy;
    this.updatedBy = updatedBy;
  }

  // Convert to Firestore document
  toFirestore() {
    return {
      commonName: this.commonName,
      localName: this.localName,
      scientificName: this.scientificName,
      category: this.category,
      idealTemperature: this.idealTemperature,
      idealHumidity: this.idealHumidity,
      soilMoisture: this.soilMoisture,
      bestSoilType: this.bestSoilType,
      bestSoilTypeSeedling: this.bestSoilTypeSeedling,
      bestSoilTypeMature: this.bestSoilTypeMature,
      soilPH: this.soilPH,
      keyNotesAndTips: this.keyNotesAndTips,
      plantingMethod: this.plantingMethod,
      maturityTime: this.maturityTime,
      spacing: this.spacing,
      wateringNeeds: this.wateringNeeds,
      lightRequirement: this.lightRequirement,
      fertilizer: this.fertilizer,
      growthHabit: this.growthHabit,
      harvestPeriod: this.harvestPeriod,
      expectedYield: this.expectedYield,
      commonPests: this.commonPests,
      commonDiseases: this.commonDiseases,
      companionPlants: this.companionPlants,
      incompatiblePlants: this.incompatiblePlants,
      seasonalCare: this.seasonalCare,
      imageUrl: this.imageUrl,
      imageBase64: this.imageBase64,
      descriptionLinks: this.descriptionLinks,
      sampleImages: this.sampleImages,
      tags: this.tags,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      createdBy: this.createdBy,
      updatedBy: this.updatedBy
    };
  }

  // Create from Firestore document
  static fromFirestore(doc) {
    const data = doc.data();
    return new Plant({
      id: doc.id,
      ...data
    });
  }

  // Optional helper for UI that still expects a single string
  getCombinedBestSoilType() {
    if (this.bestSoilTypeSeedling || this.bestSoilTypeMature) {
      const s = this.bestSoilTypeSeedling ? `Seedling: ${this.bestSoilTypeSeedling}` : '';
      const m = this.bestSoilTypeMature ? `Mature: ${this.bestSoilTypeMature}` : '';
      return [s, m].filter(Boolean).join('. ');
    }
    return this.bestSoilType || '';
  }

  // Prefer inline base64 data URL if present, then imageUrl
  getDisplayImagePath() {
    if (this.imageBase64 && typeof this.imageBase64 === 'string' && this.imageBase64.length > 0) {
      const hasPrefix = this.imageBase64.startsWith('data:image');
      return hasPrefix ? this.imageBase64 : `data:image/jpeg;base64,${this.imageBase64}`;
    }
    return this.imageUrl || null;
  }

  // Validation
  validate() {
    const errors = [];

    if (!this.commonName || this.commonName.trim().length < 2) {
      errors.push('Common name must be at least 2 characters long');
    }

    if (!this.category || this.category.trim().length === 0) {
      errors.push('Category is required');
    }

    if (!['full-sun', 'partial-shade', 'shade'].includes(this.lightRequirement)) {
      errors.push('Light requirement must be full-sun, partial-shade, or shade');
    }

    if (!['low', 'medium', 'high'].includes(this.wateringNeeds)) {
      errors.push('Watering needs must be low, medium, or high');
    }

    if (this.idealTemperature.min >= this.idealTemperature.max) {
      errors.push('Temperature minimum must be less than maximum');
    }

    if (this.idealHumidity.min >= this.idealHumidity.max) {
      errors.push('Humidity minimum must be less than maximum');
    }

    if (this.soilMoisture.min >= this.soilMoisture.max) {
      errors.push('Soil moisture minimum must be less than maximum');
    }

    if (this.soilPH.min >= this.soilPH.max) {
      errors.push('Soil pH minimum must be less than maximum');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Update timestamp
  touch(userId = '') {
    this.updatedAt = new Date().toISOString();
    this.updatedBy = userId;
  }
}

// Plant categories based on agricultural data
export const PLANT_CATEGORIES = [
  'Vegetables',
  'Herbs',
  'Fruits',
  'Leafy Greens',
  'Root Crops',
  'Legumes',
  'Grains',
  'Spices',
  'Ornamental',
  'Trees'
];

// Planting methods
export const PLANTING_METHODS = [
  { value: 'seedling', label: 'Seedling', description: 'Start from seedlings' },
  { value: 'direct-seed', label: 'Direct Seed', description: 'Plant seeds directly' },
  { value: 'transplant', label: 'Transplant', description: 'Transplant mature plants' },
  { value: 'cutting', label: 'Cutting', description: 'Propagate from cuttings' }
];

// Light requirements
export const LIGHT_REQUIREMENTS = [
  { value: 'full-sun', label: 'Full Sun', description: '6+ hours direct sunlight', icon: '☀️' },
  { value: 'partial-shade', label: 'Partial Shade', description: '3-6 hours sunlight', icon: '⛅' },
  { value: 'shade', label: 'Shade', description: 'Less than 3 hours direct sunlight', icon: '🌤️' }
];

// Watering needs
export const WATERING_NEEDS = [
  { value: 'low', label: 'Low Water', description: 'Drought tolerant', color: '#FFC107' },
  { value: 'medium', label: 'Medium Water', description: 'Regular watering', color: '#2196F3' },
  { value: 'high', label: 'High Water', description: 'Frequent watering', color: '#03DAC6' }
];

// Growth habits
export const GROWTH_HABITS = [
  'Bush/Compact',
  'Vine/Climbing',
  'Spreading',
  'Upright',
  'Tree',
  'Ground Cover',
  'Rosette'
];

// Common soil types from agricultural data
export const COMMON_SOIL_DESCRIPTIONS = [
  'Well-drained loam',
  'Sandy loam, rich in organic matter',
  'Clay loam',
  'Sandy soil with good drainage',
  'Rich, moist soil',
  'Fine, well-drained mix for seedlings',
  'Loose, sandy loam with excellent drainage'
];

export default Plant;
