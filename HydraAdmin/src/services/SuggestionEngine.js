/**
 * Suggestion Engine
 * Extensible system for plant-soil recommendations
 * Designed to support future AI integration and IoT data
 */

import Plant from '../models/Plant';
import SoilType from '../models/SoilType';
import PlantRequirement from '../models/PlantRequirement';

export class SuggestionEngine {
  constructor() {
    this.algorithms = new Map();
    this.dataProviders = new Map();
    this.filters = new Map();
    
    // Register default algorithms
    this.registerAlgorithm('basic', new BasicCompatibilityAlgorithm());
    this.registerAlgorithm('environmental', new EnvironmentalMatchAlgorithm());
    this.registerAlgorithm('seasonal', new SeasonalOptimizationAlgorithm());
    
    // Register default data providers
    this.registerDataProvider('static', new StaticDataProvider());
    
    // Register default filters
    this.registerFilter('compatibility', new CompatibilityFilter());
    this.registerFilter('climate', new ClimateFilter());
    this.registerFilter('maintenance', new MaintenanceFilter());
  }

  // Register a new algorithm
  registerAlgorithm(name, algorithm) {
    this.algorithms.set(name, algorithm);
  }

  // Register a new data provider (for future IoT integration)
  registerDataProvider(name, provider) {
    this.dataProviders.set(name, provider);
  }

  // Register a new filter
  registerFilter(name, filter) {
    this.filters.set(name, filter);
  }

  // Main suggestion method
  async getSuggestions(criteria = {}) {
    try {
      const {
        plantId = null,
        soilTypeId = null,
        location = null,
        season = null,
        experience = 'medium',
        preferences = {},
        algorithms = ['basic', 'environmental'],
        filters = ['compatibility'],
        limit = 10
      } = criteria;

      // Get data from providers
      const data = await this.gatherData(criteria);
      
      // Generate suggestions using specified algorithms
      let suggestions = [];
      for (const algorithmName of algorithms) {
        const algorithm = this.algorithms.get(algorithmName);
        if (algorithm) {
          const algorithmSuggestions = await algorithm.generateSuggestions(data, criteria);
          suggestions = suggestions.concat(algorithmSuggestions);
        }
      }

      // Apply filters
      for (const filterName of filters) {
        const filter = this.filters.get(filterName);
        if (filter) {
          suggestions = filter.apply(suggestions, criteria);
        }
      }

      // Remove duplicates and sort by score
      suggestions = this.deduplicateAndSort(suggestions);

      // Limit results
      return suggestions.slice(0, limit);

    } catch (error) {
      console.error('[SuggestionEngine] Error generating suggestions:', error);
      throw error;
    }
  }

  // Gather data from all registered providers
  async gatherData(criteria) {
    const data = {
      plants: [],
      soilTypes: [],
      requirements: [],
      environmental: {},
      iot: {}
    };

    for (const [name, provider] of this.dataProviders) {
      try {
        const providerData = await provider.getData(criteria);
        data.plants = data.plants.concat(providerData.plants || []);
        data.soilTypes = data.soilTypes.concat(providerData.soilTypes || []);
        data.requirements = data.requirements.concat(providerData.requirements || []);
        
        if (providerData.environmental) {
          data.environmental[name] = providerData.environmental;
        }
        
        if (providerData.iot) {
          data.iot[name] = providerData.iot;
        }
      } catch (error) {
        console.warn(`[SuggestionEngine] Provider ${name} failed:`, error);
      }
    }

    return data;
  }

  // Remove duplicates and sort by score
  deduplicateAndSort(suggestions) {
    const seen = new Set();
    const unique = suggestions.filter(suggestion => {
      const key = `${suggestion.plantId}-${suggestion.soilTypeId}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });

    return unique.sort((a, b) => b.score - a.score);
  }

  // Get plant recommendations for a specific soil type
  async getPlantRecommendations(soilTypeId, criteria = {}) {
    return this.getSuggestions({
      ...criteria,
      soilTypeId,
      algorithms: ['basic', 'environmental', 'seasonal']
    });
  }

  // Get soil recommendations for a specific plant
  async getSoilRecommendations(plantId, criteria = {}) {
    return this.getSuggestions({
      ...criteria,
      plantId,
      algorithms: ['basic', 'environmental']
    });
  }

  // Get companion plant suggestions
  async getCompanionPlants(plantId, criteria = {}) {
    const data = await this.gatherData(criteria);
    const plant = data.plants.find(p => p.id === plantId);
    
    if (!plant || !plant.companionPlants) {
      return [];
    }

    const companions = data.plants.filter(p => 
      plant.companionPlants.includes(p.id)
    );

    return companions.map(companion => ({
      plantId: companion.id,
      plant: companion,
      score: 90, // High score for known companions
      reason: 'Known companion plant',
      benefits: ['Mutual growth benefits', 'Pest control', 'Soil improvement']
    }));
  }
}

// Basic compatibility algorithm
class BasicCompatibilityAlgorithm {
  async generateSuggestions(data, criteria) {
    const suggestions = [];
    
    for (const plant of data.plants) {
      for (const soilType of data.soilTypes) {
        const requirement = data.requirements.find(r => 
          r.plantId === plant.id && r.soilTypeId === soilType.id
        );

        if (requirement) {
          suggestions.push({
            plantId: plant.id,
            soilTypeId: soilType.id,
            plant,
            soilType,
            requirement,
            score: requirement.compatibilityScore || 50,
            algorithm: 'basic',
            reason: `Compatibility: ${requirement.compatibility}`,
            details: {
              compatibility: requirement.compatibility,
              growthRate: requirement.growthRate,
              yieldExpectation: requirement.yieldExpectation
            }
          });
        } else {
          // Calculate basic compatibility if no requirement exists
          const score = this.calculateBasicCompatibility(plant, soilType);
          if (score > 30) { // Only suggest if score is reasonable
            suggestions.push({
              plantId: plant.id,
              soilTypeId: soilType.id,
              plant,
              soilType,
              score,
              algorithm: 'basic',
              reason: 'Estimated compatibility based on basic parameters',
              details: {
                estimated: true,
                phMatch: this.checkPhCompatibility(plant, soilType),
                drainageMatch: this.checkDrainageCompatibility(plant, soilType)
              }
            });
          }
        }
      }
    }

    return suggestions;
  }

  calculateBasicCompatibility(plant, soilType) {
    let score = 50; // Base score

    // pH compatibility
    if (this.checkPhCompatibility(plant, soilType)) {
      score += 20;
    } else {
      score -= 15;
    }

    // Drainage compatibility
    if (this.checkDrainageCompatibility(plant, soilType)) {
      score += 15;
    } else {
      score -= 10;
    }

    return Math.max(0, Math.min(100, score));
  }

  checkPhCompatibility(plant, soilType) {
    if (!plant.soilPH || !soilType.phRange) return true;
    
    return !(plant.soilPH.max < soilType.phRange.min || 
             plant.soilPH.min > soilType.phRange.max);
  }

  checkDrainageCompatibility(plant, soilType) {
    // Simple drainage compatibility check
    const drainageMap = { low: 1, medium: 2, high: 3, excellent: 4 };
    const plantDrainage = drainageMap[plant.wateringNeeds] || 2;
    const soilDrainage = drainageMap[soilType.drainage] || 2;
    
    return Math.abs(plantDrainage - soilDrainage) <= 1;
  }
}

// Environmental matching algorithm
class EnvironmentalMatchAlgorithm {
  async generateSuggestions(data, criteria) {
    const suggestions = [];
    const { location, season, climate } = criteria;

    for (const plant of data.plants) {
      for (const soilType of data.soilTypes) {
        const score = this.calculateEnvironmentalScore(plant, soilType, criteria);
        
        if (score > 40) {
          suggestions.push({
            plantId: plant.id,
            soilTypeId: soilType.id,
            plant,
            soilType,
            score,
            algorithm: 'environmental',
            reason: 'Environmental conditions match',
            details: {
              temperatureMatch: this.checkTemperatureMatch(plant, criteria),
              humidityMatch: this.checkHumidityMatch(plant, criteria),
              seasonalSuitability: this.checkSeasonalSuitability(plant, season)
            }
          });
        }
      }
    }

    return suggestions;
  }

  calculateEnvironmentalScore(plant, soilType, criteria) {
    let score = 60; // Base environmental score

    // Temperature matching
    if (this.checkTemperatureMatch(plant, criteria)) {
      score += 15;
    } else {
      score -= 20;
    }

    // Humidity matching
    if (this.checkHumidityMatch(plant, criteria)) {
      score += 10;
    } else {
      score -= 10;
    }

    // Seasonal suitability
    if (this.checkSeasonalSuitability(plant, criteria.season)) {
      score += 15;
    } else {
      score -= 15;
    }

    return Math.max(0, Math.min(100, score));
  }

  checkTemperatureMatch(plant, criteria) {
    if (!plant.idealTemperature || !criteria.temperature) return true;
    
    const plantTemp = plant.idealTemperature;
    const currentTemp = criteria.temperature;
    
    return currentTemp >= plantTemp.min && currentTemp <= plantTemp.max;
  }

  checkHumidityMatch(plant, criteria) {
    if (!plant.idealHumidity || !criteria.humidity) return true;
    
    const plantHumidity = plant.idealHumidity;
    const currentHumidity = criteria.humidity;
    
    return currentHumidity >= plantHumidity.min && currentHumidity <= plantHumidity.max;
  }

  checkSeasonalSuitability(plant, season) {
    if (!season || !plant.plantingSeasons) return true;
    
    return plant.plantingSeasons.includes(season);
  }
}

// Seasonal optimization algorithm
class SeasonalOptimizationAlgorithm {
  async generateSuggestions(data, criteria) {
    const suggestions = [];
    const currentSeason = criteria.season || this.getCurrentSeason();

    for (const plant of data.plants) {
      for (const soilType of data.soilTypes) {
        const requirement = data.requirements.find(r => 
          r.plantId === plant.id && r.soilTypeId === soilType.id
        );

        if (requirement && requirement.seasonalPerformance) {
          const seasonalScore = this.getSeasonalScore(requirement.seasonalPerformance, currentSeason);
          
          if (seasonalScore > 50) {
            suggestions.push({
              plantId: plant.id,
              soilTypeId: soilType.id,
              plant,
              soilType,
              requirement,
              score: seasonalScore,
              algorithm: 'seasonal',
              reason: `Optimal for ${currentSeason} season`,
              details: {
                season: currentSeason,
                performance: requirement.seasonalPerformance[currentSeason],
                nextSeasonPerformance: requirement.seasonalPerformance[this.getNextSeason(currentSeason)]
              }
            });
          }
        }
      }
    }

    return suggestions;
  }

  getSeasonalScore(seasonalPerformance, season) {
    const performanceMap = { poor: 25, fair: 50, good: 75, excellent: 100 };
    return performanceMap[seasonalPerformance[season]] || 50;
  }

  getCurrentSeason() {
    const month = new Date().getMonth();
    if (month >= 2 && month <= 4) return 'spring';
    if (month >= 5 && month <= 7) return 'summer';
    if (month >= 8 && month <= 10) return 'autumn';
    return 'winter';
  }

  getNextSeason(currentSeason) {
    const seasons = ['spring', 'summer', 'autumn', 'winter'];
    const currentIndex = seasons.indexOf(currentSeason);
    return seasons[(currentIndex + 1) % 4];
  }
}

// Static data provider (reads from Firestore)
class StaticDataProvider {
  async getData(criteria) {
    // This would typically fetch from Firestore
    // For now, return empty arrays - will be implemented with actual data fetching
    return {
      plants: [],
      soilTypes: [],
      requirements: []
    };
  }
}

// Filters
class CompatibilityFilter {
  apply(suggestions, criteria) {
    const minCompatibility = criteria.minCompatibility || 'fair';
    const compatibilityOrder = ['poor', 'fair', 'good', 'excellent'];
    const minIndex = compatibilityOrder.indexOf(minCompatibility);
    
    return suggestions.filter(suggestion => {
      if (suggestion.requirement && suggestion.requirement.compatibility) {
        const compatibilityIndex = compatibilityOrder.indexOf(suggestion.requirement.compatibility);
        return compatibilityIndex >= minIndex;
      }
      return suggestion.score >= 50; // Default threshold for estimated compatibility
    });
  }
}

class ClimateFilter {
  apply(suggestions, criteria) {
    if (!criteria.climate) return suggestions;
    
    return suggestions.filter(suggestion => {
      // Filter based on climate requirements
      // Implementation depends on specific climate data structure
      return true; // Placeholder
    });
  }
}

class MaintenanceFilter {
  apply(suggestions, criteria) {
    const maxMaintenance = criteria.maxMaintenance || 'high';
    const maintenanceOrder = ['low', 'medium', 'high'];
    const maxIndex = maintenanceOrder.indexOf(maxMaintenance);
    
    return suggestions.filter(suggestion => {
      if (suggestion.requirement && suggestion.requirement.maintenanceLevel) {
        const maintenanceIndex = maintenanceOrder.indexOf(suggestion.requirement.maintenanceLevel);
        return maintenanceIndex <= maxIndex;
      }
      return true; // Include if maintenance level is unknown
    });
  }
}

// Export singleton instance
export const suggestionEngine = new SuggestionEngine();
export default suggestionEngine;
