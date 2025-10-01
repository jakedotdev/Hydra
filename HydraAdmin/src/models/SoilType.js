/**
 * SoilType Model
 * Represents different soil types and their characteristics
 * Based on agricultural soil data with specific features and diagnostics
 */

export class SoilType {
  constructor({
    id = null,
    name = '', // e.g., "Alfisols", "Andisols", "Aridisols"
    description = '', // Detailed description of the soil type
    
    // Key Features and Diagnostics
    keyFeatures = [], // Array of key characteristics
    diagnostics = [], // Diagnostic features for identification
    
    // Uses and Limitations
    uses = [], // Common agricultural uses
    limitations = [], // Limitations and challenges
    
    // Suitable Plants/Crops
    plantsAndCrops = [], // Array of suitable plants/crops
    suitablePlants = [], // For imported data compatibility
    suitableCrops = [], // For imported data compatibility
    
    // Physical Properties
    texture = 'Loam', // clay, sandy, silt, loam, rocky
    drainage = 'Well-drained', // poor, fair, good, excellent
    waterRetention = 'medium', // low, medium, high
    aeration = 'good', // poor, fair, good, excellent
    
    // Chemical Properties
    phRange = '6.0-7.5', // Can be string or object for compatibility
    organicMatter = 'Medium', // low, medium, high
    fertility = 'Medium', // For imported data compatibility
    nutrientLevel = {
      nitrogen: 'medium',
      phosphorus: 'medium',
      potassium: 'medium'
    },
    salinity = 'low', // low, medium, high
    
    // Image Support
    imageUrl = '', // URL or local path to soil image
    localImagePath = '', // Local storage path for offline use
    imageBase64 = '', // Inline base64 image data
    
    // Environmental Factors
    climate = [], // Climate conditions where this soil is found
    topography = [], // Typical topographic positions
    parentMaterial = '', // What the soil developed from
    
    // Management
    managementPractices = [], // Recommended management practices
    amendments = [], // Recommended soil amendments
    seasonalCare = {
      spring: [],
      summer: [],
      autumn: [],
      winter: []
    },
    
    // Agricultural Suitability
    cropSuitability = {
      vegetables: 'good', // poor, fair, good, excellent
      fruits: 'good',
      grains: 'good',
      legumes: 'good'
    },
    
    // Reference Information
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
    this.name = name;
    this.description = description;
    this.keyFeatures = keyFeatures;
    this.diagnostics = diagnostics;
    this.uses = uses;
    this.limitations = limitations;
    this.plantsAndCrops = plantsAndCrops;
    this.suitablePlants = suitablePlants;
    this.suitableCrops = suitableCrops;
    this.texture = texture;
    this.drainage = drainage;
    this.waterRetention = waterRetention;
    this.aeration = aeration;
    this.phRange = phRange;
    this.organicMatter = organicMatter;
    this.fertility = fertility;
    this.nutrientLevel = nutrientLevel;
    this.salinity = salinity;
    this.imageUrl = imageUrl;
    this.localImagePath = localImagePath;
    this.imageBase64 = imageBase64;
    this.climate = climate;
    this.topography = topography;
    this.parentMaterial = parentMaterial;
    this.managementPractices = managementPractices;
    this.amendments = amendments;
    this.seasonalCare = seasonalCare;
    this.cropSuitability = cropSuitability;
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
      name: this.name,
      description: this.description,
      keyFeatures: this.keyFeatures,
      diagnostics: this.diagnostics,
      uses: this.uses,
      limitations: this.limitations,
      plantsAndCrops: this.plantsAndCrops,
      texture: this.texture,
      drainage: this.drainage,
      waterRetention: this.waterRetention,
      aeration: this.aeration,
      phRange: this.phRange,
      organicMatter: this.organicMatter,
      nutrientLevel: this.nutrientLevel,
      salinity: this.salinity,
      climate: this.climate,
      topography: this.topography,
      parentMaterial: this.parentMaterial,
      managementPractices: this.managementPractices,
      amendments: this.amendments,
      seasonalCare: this.seasonalCare,
      cropSuitability: this.cropSuitability,
      descriptionLinks: this.descriptionLinks,
      sampleImages: this.sampleImages,
      imageUrl: this.imageUrl,
      localImagePath: this.localImagePath,
      imageBase64: this.imageBase64,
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
    return new SoilType({
      id: doc.id,
      ...data
    });
  }

  // Create from imported CSV/Excel data
  static fromImportedData(data) {
    // Combine suitable plants and crops
    const allPlants = [
      ...(data.suitablePlants || []),
      ...(data.suitableCrops || []),
      ...(data.plantsAndCrops || [])
    ].filter((item, index, arr) => arr.indexOf(item) === index); // Remove duplicates

    return new SoilType({
      name: data.name || '',
      description: data.description || `${data.name || 'Unknown'} soil type`,
      keyFeatures: data.keyFeatures || [],
      uses: data.uses || [],
      limitations: data.limitations || [],
      plantsAndCrops: allPlants,
      suitablePlants: data.suitablePlants || [],
      suitableCrops: data.suitableCrops || [],
      texture: data.texture || 'Loam',
      drainage: data.drainage || 'Well-drained',
      phRange: data.phRange || '6.0-7.0',
      organicMatter: data.organicMatter || 'Medium',
      fertility: data.fertility || 'Medium',
      imageUrl: data.imageUrl || '',
      imageBase64: data.imageBase64 || '',
      references: data.references || [],
      soilOrder: data.soilOrder || data.name || '',
      createdAt: data.createdAt || new Date(),
      updatedAt: data.updatedAt || new Date()
    });
  }

  // Get essential display data (for optimized UI)
  getEssentialData() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      texture: this.texture,
      drainage: this.drainage,
      phRange: this.getFormattedPHRange(),
      organicMatter: this.organicMatter,
      fertility: this.fertility,
      keyFeatures: this.keyFeatures.slice(0, 3), // Show only first 3
      plantsAndCrops: this.getAllSuitablePlants().slice(0, 4), // Show only first 4
      imageUrl: this.imageUrl,
      localImagePath: this.localImagePath,
      qualityScore: this.getQualityScore(),
      diagnostics: (this.diagnostics || []).slice(0, 2),
      uses: (this.uses || []).slice(0, 2),
      descriptionLinksCount: (this.descriptionLinks || []).length,
      hasImage: this.hasImage()
    };
  }

  // Get all suitable plants (combined from all sources)
  getAllSuitablePlants() {
    const allPlants = [
      ...this.plantsAndCrops,
      ...this.suitablePlants,
      ...this.suitableCrops
    ];
    // Remove duplicates and empty values
    return [...new Set(allPlants.filter(plant => plant && plant.trim()))];
  }

  // Format pH range for display
  getFormattedPHRange() {
    if (typeof this.phRange === 'string') {
      return this.phRange;
    }
    if (this.phRange && this.phRange.min && this.phRange.max) {
      return `${this.phRange.min}-${this.phRange.max}`;
    }
    return '6.0-7.0';
  }

  // Calculate quality score based on available data
  getQualityScore() {
    let score = 0;
    let maxScore = 0;

    // Name and description (20 points)
    maxScore += 20;
    if (this.name && this.name.trim()) score += 10;
    if (this.description && this.description.trim()) score += 10;

    // Key features (20 points)
    maxScore += 20;
    if (this.keyFeatures && this.keyFeatures.length > 0) score += 20;

    // Physical properties (20 points)
    maxScore += 20;
    if (this.texture && this.texture.trim()) score += 5;
    if (this.drainage && this.drainage.trim()) score += 5;
    if (this.organicMatter && this.organicMatter.trim()) score += 5;
    if (this.phRange) score += 5;

    // Uses and limitations (20 points)
    maxScore += 20;
    if (this.uses && this.uses.length > 0) score += 10;
    if (this.limitations && this.limitations.length > 0) score += 10;

    // Suitable plants/crops (20 points)
    maxScore += 20;
    const allPlants = this.getAllSuitablePlants();
    if (allPlants.length > 0) score += 20;

    return Math.round((score / maxScore) * 100);
  }

  // Check if soil type has image
  hasImage() {
    return !!(this.imageUrl || this.localImagePath);
  }

  // Get display image path
  getDisplayImagePath() {
    if (this.imageBase64 && typeof this.imageBase64 === 'string' && this.imageBase64.length > 0) {
      // Assume jpeg if not prefixed; UI can still render generic data URL
      const hasPrefix = this.imageBase64.startsWith('data:image');
      return hasPrefix ? this.imageBase64 : `data:image/jpeg;base64,${this.imageBase64}`;
    }
    return this.localImagePath || this.imageUrl || null;
  }

  // Validation
  validate() {
    const errors = [];

    if (!this.name || this.name.trim().length < 2) {
      errors.push('Soil type name must be at least 2 characters long');
    }

    if (!this.description || this.description.trim().length < 10) {
      errors.push('Description must be at least 10 characters long');
    }

    if (this.phRange.min >= this.phRange.max) {
      errors.push('pH minimum must be less than maximum');
    }

    if (this.phRange.min < 0 || this.phRange.max > 14) {
      errors.push('pH values must be between 0 and 14');
    }

    {
      const d = (this.drainage || '').toString().toLowerCase();
      const allowedDrainage = ['poor', 'fair', 'medium', 'good', 'excellent'];
      if (!allowedDrainage.includes(d)) {
        errors.push('Drainage must be poor, fair, medium, good, or excellent');
      } else {
        this.drainage = d;
      }
    }

    {
      const t = (this.texture || '').toString().toLowerCase();
      const allowedTextures = ['clay', 'sandy', 'silt', 'loam', 'rocky'];
      if (!allowedTextures.includes(t)) {
        errors.push('Texture must be clay, sandy, silt, loam, or rocky');
      } else {
        this.texture = t;
      }
    }

    if (!this.keyFeatures || this.keyFeatures.length === 0) {
      errors.push('At least one key feature is required');
    }

    if (!this.uses || this.uses.length === 0) {
      errors.push('At least one use case is required');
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

  // Get soil quality score (0-100)
  getQualityScore() {
    let score = 50; // Base score

    // pH score (optimal range 6.0-7.5)
    const avgPh = (this.phRange.min + this.phRange.max) / 2;
    if (avgPh >= 6.0 && avgPh <= 7.5) {
      score += 15;
    } else if (avgPh >= 5.5 && avgPh <= 8.0) {
      score += 10;
    } else if (avgPh >= 5.0 && avgPh <= 8.5) {
      score += 5;
    }

    // Drainage score
    const drainageScores = { poor: 0, medium: 5, good: 10, excellent: 15 };
    score += drainageScores[this.drainageLevel] || 0;

    // Organic matter score
    const organicScores = { low: 0, medium: 10, high: 20 };
    score += organicScores[this.organicMatter] || 0;

    // Aeration score
    const aerationScores = { poor: 0, fair: 5, good: 10, excellent: 15 };
    score += aerationScores[this.aeration] || 0;

    return Math.min(100, Math.max(0, score));
  }
}

// Soil textures
export const SOIL_TEXTURES = [
  { value: 'clay', label: 'Clay', description: 'Fine particles, poor drainage, high nutrients' },
  { value: 'sandy', label: 'Sandy', description: 'Large particles, good drainage, low nutrients' },
  { value: 'silt', label: 'Silt', description: 'Medium particles, moderate drainage' },
  { value: 'loam', label: 'Loam', description: 'Balanced mix, ideal for most plants' },
  { value: 'rocky', label: 'Rocky', description: 'Contains rocks and stones, good drainage' }
];

// Drainage levels
export const DRAINAGE_LEVELS = [
  { value: 'poor', label: 'Poor', description: 'Water sits on surface' },
  { value: 'medium', label: 'Medium', description: 'Moderate water movement' },
  { value: 'good', label: 'Good', description: 'Water drains well' },
  { value: 'excellent', label: 'Excellent', description: 'Very fast drainage' }
];

// Organic matter levels
export const ORGANIC_MATTER_LEVELS = [
  { value: 'low', label: 'Low (0-2%)', description: 'Minimal organic content' },
  { value: 'medium', label: 'Medium (2-5%)', description: 'Moderate organic content' },
  { value: 'high', label: 'High (5%+)', description: 'Rich organic content' }
];

// Nutrient levels
export const NUTRIENT_LEVELS = [
  { value: 'low', label: 'Low', color: '#F44336' },
  { value: 'medium', label: 'Medium', color: '#FF9800' },
  { value: 'high', label: 'High', color: '#4CAF50' }
];

// Aeration levels
export const AERATION_LEVELS = [
  { value: 'poor', label: 'Poor', description: 'Compacted, little air space' },
  { value: 'fair', label: 'Fair', description: 'Some air space' },
  { value: 'good', label: 'Good', description: 'Good air circulation' },
  { value: 'excellent', label: 'Excellent', description: 'Excellent air circulation' }
];

// Soil orders based on USDA classification
export const SOIL_ORDERS = [
  { name: 'Alfisols', description: 'Base saturation less weathered than Ultisols' },
  { name: 'Andisols', description: 'Volcanic soils, often fertile, good soil retention' },
  { name: 'Aridisols', description: 'Dry soils with accumulation of salts, carbonates' },
  { name: 'Entisols', description: 'Little horizon development, very young soils' },
  { name: 'Gelisols', description: 'Permafrost within 2m, cold adapted plants only' },
  { name: 'Histosols', description: 'Very high organic matter, often waterlogged' },
  { name: 'Inceptisols', description: 'Weak horizon development, moderate productivity' },
  { name: 'Mollisols', description: 'Very fertile soils, high in organic matter' },
  { name: 'Oxisols', description: 'Highly weathered, low in nutrients, acidic' },
  { name: 'Spodosols', description: 'Low fertility without heavy management, acidic' },
  { name: 'Ultisols', description: 'Highly weathered soils, often acidic' },
  { name: 'Vertisols', description: 'Good water retention, excellent for rice paddies' }
];

// Common soil amendments
export const COMMON_AMENDMENTS = [
  'Compost',
  'Peat moss',
  'Vermiculite',
  'Perlite',
  'Sand',
  'Lime',
  'Sulfur',
  'Bone meal',
  'Blood meal',
  'Manure',
  'Mulch',
  'Biochar'
];

// Crop suitability levels
export const SUITABILITY_LEVELS = [
  { value: 'poor', label: 'Poor', color: '#F44336', description: 'Not recommended' },
  { value: 'fair', label: 'Fair', color: '#FF9800', description: 'Possible with amendments' },
  { value: 'good', label: 'Good', color: '#4CAF50', description: 'Well suited' },
  { value: 'excellent', label: 'Excellent', color: '#2E7D32', description: 'Ideal conditions' }
];

export default SoilType;
