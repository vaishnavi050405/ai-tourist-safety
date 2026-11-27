/**
 * Safety Score Service - Frontend Integration Example
 * Location: frontend/tourist-ai/src/services/safetyService.js
 */

import api from './api'

/**
 * Calculate safety score for a location
 * @param {Object} locationData - Location data
 * @param {string} locationData.location - Location name (e.g., "New Delhi")
 * @param {number} locationData.lat - Latitude
 * @param {number} locationData.lng - Longitude
 * @param {string} [locationData.countryCode] - ISO country code (optional, defaults to 'IN')
 * @returns {Promise<Object>} Safety score data with breakdown
 */
export const calculateSafetyScore = async (locationData) => {
  try {
    const response = await api.post('/safety/score', {
      location: locationData.location,
      lat: locationData.lat,
      lng: locationData.lng,
      countryCode: locationData.countryCode || 'IN'
    })
    return response.data.data
  } catch (error) {
    console.error('Error calculating safety score:', error)
    throw error
  }
}

/**
 * Get safety score with weather, crime, and accident data
 * @param {number} latitude - Location latitude
 * @param {number} longitude - Location longitude
 * @param {string} locationName - Human-readable location name
 * @returns {Promise<Object>} Detailed safety analysis
 */
export const getSafetyAnalysis = async (latitude, longitude, locationName) => {
  const safetyData = await calculateSafetyScore({
    location: locationName,
    lat: latitude,
    lng: longitude
  })
  
  return {
    score: safetyData.score,
    riskLevel: safetyData.riskLevel,
    breakdown: safetyData.scoreBreakdown,
    factors: safetyData.factors.map(factor => ({
      name: factor.name,
      value: factor.value,
      score: factor.score,
      source: factor.source || 'Official Data'
    }))
  }
}

export default {
  calculateSafetyScore,
  getSafetyAnalysis
}
