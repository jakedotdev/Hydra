/**
 * PlantRequirement Model
 * Links plants to their soil requirements and compatibility
 * Represents the relationship between plants and soil types with compatibility scores
 */

export class PlantRequirement {
  constructor({
    id = null,
    plantId = '',
    soilTypeId = '',
    
    // Compatibility Assessment
    compatibility = 'good', // poor, fair, good, excellent
    compatibilityScore = 75, // 0-100 numerical score
    
    // Growth Performance Metrics
    growthRate = 'medium', // slow, medium, fast
    expectedYieldExpectation = 'medium', // low, medium, high
    maintenanceLevel = 'medium', // low, medium, high
    
    // Seasonal Performance
    seasonalPerformance = {
      spring: 'good',
      summer: 'good',
      autumn: 'fair',
      winter: 'poor'
    },
    
    // Specific Requirements for this Plant-Soil combination
    specificRequirements = {
      phOptimal: { min: 6.0, max: 7.0 },
      drainageRequired: 'good',
      organicMatterMin: 'medium',
      nutrientSupplementation: [],
      amendments: []
    },
    
    // Environmental Factors
    climateAdaptation = {
      temperature: { min: 20, max: 30 },
      humidity: { min: 50, max: 80 },
      rainfall: { min: 500, max: 1500 } // mm per year
    },
    
    // Management Requirements
    irrigationNeeds = 'medium', // low, medium, high
    fertilizationSchedule = {
      frequency: 'monthly', // weekly, biweekly, monthly, seasonal
      type: 'balanced', // nitrogen-rich, phosphorus-rich, balanced, organic
      timing: [] // Array of optimal timing
    },
    
    // Risk Assessment
    commonIssues = [], // Array of potential problems
    riskFactors = [], // Array of risk factors
    preventiveMeasures = [], // Array of preventive measures
    
    // Performance Indicators
    expectedYield = '',
    maturityTimeInSoil = '', // How this soil affects maturity time
    qualityIndicators = {
      size: 'medium', // small, medium, large
      color: 'good', // poor, fair, good, excellent
      flavor: 'good', // poor, fair, good, excellent
      nutritionalValue: 'good' // poor, fair, good, excellent
    },
    
    // Economic Factors
    costEffectiveness = 'good', // poor, fair, good, excellent
    marketValue = 'medium', // low, medium, high
    
    // Research and Notes
    researchNotes = '',
    fieldTrialResults = [],
    recommendations = [],
    
    // Administrative
    isActive = true,
    createdAt = new Date().toISOString(),
    updatedAt = new Date().toISOString(),
    createdBy = '',
    updatedBy = ''
  } = {}) {
    this.id = id;
    this.plantId = plantId;
    this.soilTypeId = soilTypeId;
    this.compatibility = compatibility;
    this.compatibilityScore = compatibilityScore;
    this.growthRate = growthRate;
    this.expectedYieldExpectation = expectedYieldExpectation;
    this.maintenanceLevel = maintenanceLevel;
    this.seasonalPerformance = seasonalPerformance;
    this.specificRequirements = specificRequirements;
    this.climateAdaptation = climateAdaptation;
    this.irrigationNeeds = irrigationNeeds;
    this.fertilizationSchedule = fertilizationSchedule;
    this.commonIssues = commonIssues;
    this.riskFactors = riskFactors;
    this.preventiveMeasures = preventiveMeasures;
    this.expectedYield = expectedYield;
    this.maturityTimeInSoil = maturityTimeInSoil;
    this.qualityIndicators = qualityIndicators;
    this.costEffectiveness = costEffectiveness;
    this.marketValue = marketValue;
    this.researchNotes = researchNotes;
    this.fieldTrialResults = fieldTrialResults;
    this.recommendations = recommendations;
    this.isActive = isActive;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    this.createdBy = createdBy;
    this.updatedBy = updatedBy;
  }

  // Convert to Firestore document
  toFirestore() {
    return {
      plantId: this.plantId,
      soilTypeId: this.soilTypeId,
      compatibility: this.compatibility,
      compatibilityScore: this.compatibilityScore,
      growthRate: this.growthRate,
      expectedYieldExpectation: this.expectedYieldExpectation,
      maintenanceLevel: this.maintenanceLevel,
      seasonalPerformance: this.seasonalPerformance,
      specificRequirements: this.specificRequirements,
      climateAdaptation: this.climateAdaptation,
      irrigationNeeds: this.irrigationNeeds,
      fertilizationSchedule: this.fertilizationSchedule,
      commonIssues: this.commonIssues,
      riskFactors: this.riskFactors,
      preventiveMeasures: this.preventiveMeasures,
      expectedYield: this.expectedYield,
      maturityTimeInSoil: this.maturityTimeInSoil,
      qualityIndicators: this.qualityIndicators,
      costEffectiveness: this.costEffectiveness,
      marketValue: this.marketValue,
      researchNotes: this.researchNotes,
      fieldTrialResults: this.fieldTrialResults,
      recommendations: this.recommendations,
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
    return new PlantRequirement({
      id: doc.id,
      ...data
    });
  }

  // Validation
  validate() {
    const errors = [];

    if (!this.plantId || this.plantId.trim().length === 0) {
      errors.push('Plant ID is required');
    }

    if (!this.soilTypeId || this.soilTypeId.trim().length === 0) {
      errors.push('Soil Type ID is required');
    }

    if (!['poor', 'fair', 'good', 'excellent'].includes(this.compatibility)) {
      errors.push('Compatibility must be poor, fair, good, or excellent');
    }

    if (this.compatibilityScore < 0 || this.compatibilityScore > 100) {
      errors.push('Compatibility score must be between 0 and 100');
    }

    if (!['slow', 'medium', 'fast'].includes(this.growthRate)) {
      errors.push('Growth rate must be slow, medium, or fast');
    }

    if (!['low', 'medium', 'high'].includes(this.expectedYieldExpectation)) {
      errors.push('Yield expectation must be low, medium, or high');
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

  // Calculate overall suitability score
  calculateSuitabilityScore() {
    let score = this.compatibilityScore;

    // Adjust based on growth rate
    const growthRateBonus = { slow: -10, medium: 0, fast: 10 };
    score += growthRateBonus[this.growthRate] || 0;

    // Adjust based on expectedYield expectation
    const expectedYieldBonus = { low: -15, medium: 0, high: 15 };
    score += expectedYieldBonus[this.expectedYieldExpectation] || 0;

    // Adjust based on maintenance level (lower maintenance is better)
    const maintenanceBonus = { low: 10, medium: 0, high: -10 };
    score += maintenanceBonus[this.maintenanceLevel] || 0;

    return Math.min(100, Math.max(0, score));
  }
}

// Compatibility levels
export const COMPATIBILITY_LEVELS = [
  { value: 'poor', label: 'Poor', color: '#F44336', description: 'Not recommended' },
  { value: 'fair', label: 'Fair', color: '#FF9800', description: 'Possible with care' },
  { value: 'good', label: 'Good', color: '#4CAF50', description: 'Well suited' },
  { value: 'excellent', label: 'Excellent', color: '#2E7D32', description: 'Ideal match' }
];

// Growth rates
export const GROWTH_RATES = [
  { value: 'slow', label: 'Slow', description: 'Extended growing period' },
  { value: 'medium', label: 'Medium', description: 'Standard growing period' },
  { value: 'fast', label: 'Fast', description: 'Quick to mature' }
];

// Yield expectations
export const YIELD_EXPECTATIONS = [
  { value: 'low', label: 'Low', color: '#FF5722' },
  { value: 'medium', label: 'Medium', color: '#FF9800' },
  { value: 'high', label: 'High', color: '#4CAF50' }
];

// Maintenance levels
export const MAINTENANCE_LEVELS = [
  { value: 'low', label: 'Low', color: '#4CAF50', description: 'Minimal care required' },
  { value: 'medium', label: 'Medium', color: '#FF9800', description: 'Regular care needed' },
  { value: 'high', label: 'High', color: '#F44336', description: 'Intensive care required' }
];

export default PlantRequirement;
