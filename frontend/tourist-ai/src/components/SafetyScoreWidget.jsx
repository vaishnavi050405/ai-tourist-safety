/**
 * SafetyScoreWidget.jsx - React Component Example
 * This component displays the comprehensive safety score with weather, crime, and accident data
 * Location: frontend/tourist-ai/src/components/SafetyScoreWidget.jsx
 */

import React, { useState, useEffect } from 'react'
import { calculateSafetyScore } from '../services/safetyService'

const SafetyScoreWidget = ({ latitude, longitude, location }) => {
  const [safetyData, setSafetyData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (latitude && longitude) {
      fetchSafetyScore()
    }
  }, [latitude, longitude])

  const fetchSafetyScore = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await calculateSafetyScore({
        location: location || 'Current Location',
        lat: latitude,
        lng: longitude
      })
      setSafetyData(data)
    } catch (err) {
      setError(err.message)
      console.error('Failed to fetch safety score:', err)
    } finally {
      setLoading(false)
    }
  }

  const getRiskColor = (riskLevel) => {
    switch (riskLevel) {
      case 'low':
        return '#10b981' // Green
      case 'moderate':
        return '#f59e0b' // Amber
      case 'high':
        return '#ef4444' // Red
      default:
        return '#6b7280' // Gray
    }
  }

  const getScoreColor = (score) => {
    if (score >= 75) return '#10b981'
    if (score >= 50) return '#f59e0b'
    return '#ef4444'
  }

  const getScoreGauge = (score) => {
    return Math.round(score / 100 * 360) // Convert to degrees
  }

  if (loading) {
    return (
      <div className="safety-score-widget loading">
        <p>Calculating safety score...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="safety-score-widget error">
        <p>Error: {error}</p>
        <button onClick={fetchSafetyScore}>Retry</button>
      </div>
    )
  }

  if (!safetyData) {
    return <div className="safety-score-widget">No data available</div>
  }

  return (
    <div className="safety-score-widget">
      {/* Main Score Display */}
      <div className="score-card">
        <div 
          className="score-circle" 
          style={{ 
            borderColor: getScoreColor(safetyData.score),
            boxShadow: `0 0 20px ${getScoreColor(safetyData.score)}33`
          }}
        >
          <div className="score-value" style={{ color: getScoreColor(safetyData.score) }}>
            {safetyData.score}
          </div>
          <div className="score-label">Safety Score</div>
        </div>

        <div className="risk-info">
          <div 
            className="risk-badge" 
            style={{ backgroundColor: getRiskColor(safetyData.riskLevel) }}
          >
            {safetyData.riskLevel.charAt(0).toUpperCase() + safetyData.riskLevel.slice(1)} Risk
          </div>
          <p className="location-name">{safetyData.location}</p>
        </div>
      </div>

      {/* Score Breakdown */}
      <div className="score-breakdown">
        <h3>Safety Score Breakdown</h3>
        <div className="breakdown-grid">
          {Object.entries(safetyData.scoreBreakdown).map(([key, value]) => (
            <div key={key} className="breakdown-item">
              <div className="breakdown-label">
                {key.split(/(?=[A-Z])/).join(' ')}
              </div>
              <div className="breakdown-bar">
                <div 
                  className="breakdown-fill" 
                  style={{ 
                    width: `${value}%`,
                    backgroundColor: getScoreColor(value)
                  }}
                />
              </div>
              <div className="breakdown-value">{value}/100</div>
            </div>
          ))}
        </div>
      </div>

      {/* Detailed Factors */}
      <div className="factors-section">
        <h3>Contributing Factors</h3>
        <div className="factors-list">
          {safetyData.factors.map((factor, index) => (
            <div key={index} className="factor-item">
              <div className="factor-header">
                <span className="factor-name">{factor.name}</span>
                <span 
                  className="factor-score" 
                  style={{ color: getScoreColor(factor.score) }}
                >
                  {factor.score}/100
                </span>
              </div>
              <div className="factor-value">{factor.value}</div>
              {factor.source && (
                <div className="factor-source">
                  Source: {factor.source}
                </div>
              )}
              {factor.temperature && (
                <div className="factor-detail">
                  Temperature: {(factor.temperature - 273.15).toFixed(1)}°C
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <button className="refresh-btn" onClick={fetchSafetyScore}>
        Refresh Safety Data
      </button>
    </div>
  )
}

export default SafetyScoreWidget
