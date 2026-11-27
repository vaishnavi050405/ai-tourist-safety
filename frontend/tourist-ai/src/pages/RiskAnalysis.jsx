import { useState, useEffect } from 'react' // Fixed imports
import { MdSearch, MdAnalytics, MdShield, MdWarning, MdDangerous, MdCheck,
         MdThumbUp, MdThumbDown, MdLocationOn, MdExplore } from 'react-icons/md'

import { getRiskAnalysis, searchLocation } from '../services/api'
import { useLocation } from '../context/LocationContext'
import './RiskAnalysis.css'



const riskColor = score => score >= 60 ? 'var(--success)' : score >= 40 ? 'var(--warning)' : 'var(--danger)'
const riskBadge = score => score >= 60 ? 'badge-success' : score >= 40 ? 'badge-warning' : 'badge-danger'

export default function RiskAnalysis() {
  const { activeLocation, updateLocation } = useLocation()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (activeLocation && activeLocation.name) {
      const name = activeLocation.name.split(',')[0]
      setQuery(name)
      // We don't call handleSearch directly because it takes an event
      // Instead we define a reusable search function
      performSearch(name)
    }
  }, [activeLocation])

  const performSearch = async (searchTerm) => {
    if (!searchTerm.trim()) return
    setLoading(true)
    try {
      let lat = activeLocation?.lat || 28.7041;
      let lng = activeLocation?.lng || 77.1025;
      let countryCode = activeLocation?.countryCode || 'IN';
      
      // If user typed a completely different location, we need to geocode it
      if (!activeLocation || !activeLocation.name.toLowerCase().includes(searchTerm.toLowerCase())) {
        const geoRes = await searchLocation(searchTerm);
        if (geoRes.data && geoRes.data.success && geoRes.data.data.length > 0) {
          lat = parseFloat(geoRes.data.data[0].lat);
          lng = parseFloat(geoRes.data.data[0].lon);
          countryCode = geoRes.data.data[0].country_code?.toUpperCase() || 'IN';
        }
      }

      const { data } = await getRiskAnalysis(searchTerm, lat, lng, countryCode)
      if (data && data.success) {
        // Keep a manually analyzed destination active across all pages.
        const destination = data.data.destination || searchTerm
        if (
          activeLocation?.lat !== lat ||
          activeLocation?.lng !== lng ||
          activeLocation?.name !== destination ||
          activeLocation?.countryCode !== countryCode
        ) {
          updateLocation(lat, lng, destination, countryCode, 'search')
        }
        processAnalysis(data.data, searchTerm)
      }
    } catch (err) {
      console.error('Failed to fetch risk analysis', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async (e) => {
    e.preventDefault()
    performSearch(query)
  }

  const processAnalysis = (analysis, searchTerm) => {
    // Handle backend returning a string or number for overallRisk
    let mappedScore = typeof analysis.overallRisk === 'number' 
      ? analysis.overallRisk 
      : (analysis.overallRisk === 'low' ? 25 : analysis.overallRisk === 'high' ? 80 : 50)

    // Auto determine risk level if backend didn't supply it directly
    let mappedLevel = analysis.riskLevel 
      ? analysis.riskLevel.charAt(0).toUpperCase() + analysis.riskLevel.slice(1)
      : (mappedScore >= 75 ? 'Low' : mappedScore >= 50 ? 'Moderate' : 'High')

    setSelected({
      name: analysis.destination || searchTerm,
      overallRisk: mappedScore,
      level: mappedLevel,
      tips: analysis.recommendations 
        ? analysis.recommendations.map((text, i) => ({ ok: i % 2 === 0, text })) // Mock alternating good/bad tip indicators
        : [
            { ok: true,  text: 'Always share itinerary with family' },
            { ok: true,  text: 'Keep emergency cash separate' },
            { ok: false, text: 'Avoid unfamiliar areas at night' }
          ],
      details: analysis.details || {}
    })
  }

  const color = selected ? riskColor(selected.overallRisk) : 'var(--primary)'

  return (
    <div className="risk-page animate-fadeIn">
      <div className="section-header">
        <h1 className="section-title">🤖 AI Risk Analysis</h1>
        <p className="section-subtitle">Deep safety analysis powered by machine learning models</p>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="risk-search-bar card">
        <div className="risk-search-inner">
          <MdLocationOn style={{ color: 'var(--primary)', fontSize: '1.3rem' }} />
          <input
            type="text"
            className="risk-input"
            placeholder="Enter destination (e.g. Goa, Manali, Shimla...)"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <span className="spinner" style={{width:18,height:18}}/> : <><MdSearch /> Analyze</>}
          </button>
        </div>

      </form>

      {/* Results */}
      {selected ? (
        <div className="risk-results">
        {/* Score Overview */}
        <div className="card risk-overview">
          <div className="ro-score-area">
            <svg viewBox="0 0 160 160" width="160" height="160">
              <circle cx="80" cy="80" r="65" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="14"/>
              <circle cx="80" cy="80" r="65"
                fill="none" stroke={color} strokeWidth="14"
                strokeDasharray={`${2*Math.PI*65}`}
                strokeDashoffset={`${2*Math.PI*65*(1-selected.overallRisk/100)}`}
                strokeLinecap="round" transform="rotate(-90 80 80)"
                style={{ filter: `drop-shadow(0 0 10px ${color})` }}
              />
              <text x="80" y="74" textAnchor="middle" fill={color} fontSize="32" fontWeight="800">{selected.overallRisk}</text>
              <text x="80" y="94" textAnchor="middle" fill="#a0a8c0" fontSize="13">Safety Score</text>
            </svg>
            <div>
              <h2 className="ro-dest">{selected.name}</h2>
              <span className={`badge ${riskBadge(selected.overallRisk)}`} style={{ fontSize: '0.9rem', padding: '6px 16px' }}>
                {selected.level} Risk
              </span>
              <p className="ro-updated">Last updated: 2 hours ago · AI Model v3.2</p>
            </div>
          </div>
        </div>


        
        {/* Live Situation Analysis */}
        <div className="card risk-live-details-card">
          <h3 className="chart-title" style={{ marginBottom: 20 }}>Live Situation Analysis</h3>
          <div className="live-details-grid">
            <div className="live-detail-item">
               <div className="live-icon-circle" style={{ background: 'rgba(255, 71, 87, 0.1)', color: '#ff4757' }}>
                  <MdShield />
               </div>
               <div className="live-info">
                  <p className="live-label">Crime Rate</p>
                  <p className="live-value">{selected.details?.crime || 'Calculating...'}</p>
               </div>
            </div>
            <div className="live-detail-item">
               <div className="live-icon-circle" style={{ background: 'rgba(46, 213, 115, 0.1)', color: '#2ed573' }}>
                  <MdAnalytics />
               </div>
               <div className="live-info">
                  <p className="live-label">Crowd Density</p>
                  <p className="live-value">{selected.details?.crowd || 'Calculating...'}</p>
               </div>
            </div>
            <div className="live-detail-item">
               <div className="live-icon-circle" style={{ background: 'rgba(55, 126, 255, 0.1)', color: '#377eff' }}>
                  <MdWarning />
               </div>
               <div className="live-info">
                  <p className="live-label">Accident History</p>
                  <p className="live-value">{selected.details?.transport || 'Calculating...'}</p>
               </div>
            </div>
            <div className="live-detail-item">
               <div className="live-icon-circle" style={{ background: 'rgba(255, 165, 2, 0.1)', color: '#ffa502' }}>
                  <MdExplore />
               </div>
               <div className="live-info">
                  <p className="live-label">Local Weather</p>
                  <p className="live-value">{selected.details?.weather || 'Calculating...'}</p>
               </div>
            </div>
          </div>
        </div>

        {/* Safety Tips */}
        <div className="card risk-tips-card">
          <h3 className="chart-title" style={{ marginBottom: 20 }}>AI Safety Recommendations</h3>
          <div className="tips-grid">
            {selected.tips.map((tip, i) => (
              <div key={i} className={`tip-item ${tip.ok ? 'tip-good' : 'tip-bad'}`}>
                <span className="tip-icon">{tip.ok ? <MdCheck /> : <MdWarning />}</span>
                <span>{tip.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      ) : (
        <div className="card risk-initial-state">
           <div className="ri-content">
              <MdAnalytics className="ri-icon" />
              <h3>Enter a location to analyze</h3>
              <p>Type a destination above to see real-time safety scores, crowd density, and risk factors.</p>
           </div>
        </div>
      )}
    </div>
  )
}
