import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLocation } from '../context/LocationContext'
import { MdShield, MdMap, MdAnalytics, MdSos, MdFlightTakeoff, MdGroup, MdAdd,
         MdArrowForward, MdTrendingUp, MdNotifications, MdLocationOn, MdSearch } from 'react-icons/md'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { getUserStats, getHazardZones, getSafetyScore, getNearbyServices, searchLocation, getCrowdStatus, getMyTrips } from '../services/api'
import './Dashboard.css'

const riskConfig = {
  low:    { color: '#2ed573', label: 'Low Risk' },
  moderate: { color: '#ffc107', label: 'Moderate' },
  medium: { color: '#ffc107', label: 'Moderate' },
  high:   { color: '#ff4757', label: 'High Risk' },
}

const getWeatherDesc = (code) => {
  const codes = {
    0: 'Clear Sky', 1: 'Mainly Clear', 2: 'Partly Cloudy', 3: 'Overcast',
    45: 'Foggy', 48: 'Rime Fog', 51: 'Light Drizzle', 53: 'Moderate Drizzle',
    55: 'Dense Drizzle', 61: 'Slight Rain', 63: 'Moderate Rain', 65: 'Heavy Rain',
    71: 'Slight Snow', 73: 'Moderate Snow', 75: 'Heavy Snow', 95: 'Thunderstorm',
  }
  return codes[code] || 'Cloudy'
}

const getWeatherIcon = (code) => {
  if (code === 0) return '☀️'
  if (code <= 3) return '⛅'
  if (code >= 45 && code <= 48) return '🌫️'
  if (code >= 51 && code <= 67) return '🌧️'
  if (code >= 71 && code <= 77) return '❄️'
  if (code >= 80 && code <= 82) return '🌦️'
  if (code >= 95) return '⚡'
  return '☁️'
}

// Trend data will be generated dynamically based on historical records

const quickLinks = [
  { to: '/app/map',       icon: <MdMap />,           label: 'Safety Map',     color: 'teal',   desc: 'View live hazard zones' },
  { to: '/app/risk',      icon: <MdAnalytics />,     label: 'Risk Analysis',  color: 'purple', desc: 'AI destination safety' },
  { to: '/app/sos',       icon: <MdSos />,           label: 'Emergency SOS',  color: 'red',    desc: 'One-tap alert system' },
  { to: '/app/planner',   icon: <MdFlightTakeoff />, label: 'Travel Planner', color: 'orange', desc: 'Plan safe itineraries' },
]

export default function Dashboard() {
  const { user } = useAuth()
  const { activeLocation, updateLocation, liveLocation, liveLocationStatus, liveLocationError, refreshLiveLocation } = useLocation()
  const [safetyScore, setSafetyScore] = useState(null)
  const [location, setLocation] = useState('Detecting...')
  const [weather, setWeather] = useState('')
  const [weatherIcon, setWeatherIcon] = useState('☁️')
  const [loading, setLoading] = useState(true)
  const [userStats, setUserStats] = useState({ trips: 0, sos: 0, reports: 0, safeZones: 48 })
  const [coords, setCoords] = useState(null)
  const [countryCode, setCountryCode] = useState('IN')
  const [crowdStatus, setCrowdStatus] = useState({ level: 'Low', score: 20, color: '#2ed573', venueCount: 0, localHour: null, timeMultiplier: 20, isWeekend: false })
  const [crowdLoading, setCrowdLoading] = useState(false)
  const [plannedTrips, setPlannedTrips] = useState([])
  const prevCoordsRef = useRef(null)
  const prevLocNameRef = useRef(null)
  
  // Unified Map & Search State
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const destMarkerRef = useRef(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const searchTimeoutRef = useRef(null)
  const [dbZones, setDbZones] = useState([])
  const [localTime, setLocalTime] = useState('')
  const [localDate, setLocalDate] = useState('')
  const [activeLocationName, setActiveLocationName] = useState('Your Location')

  useEffect(() => {
    const loadZones = async () => {
      try {
        const { data } = await getHazardZones()
        if (data && data.success) {
          setDbZones(data.data.map(z => ({
            ...z,
            risk: z.risk_level === 'moderate' ? 'medium' : (z.risk_level === 'critical' ? 'high' : z.risk_level)
          })))
        }
      } catch (err) {}
    }
    loadZones()

    const loadTrips = async () => {
      try {
        const { data } = await getMyTrips()
        if (data && data.success) {
          setPlannedTrips(data.data.slice(0, 3)) // Show top 3 planned trips
          setUserStats(prev => ({ ...prev, trips: data.data.length }))
        }
      } catch (err) {}
    }
    loadTrips()
    


  }, [])

  useEffect(() => {
    if (!liveLocation?.lat || !liveLocation?.lng) return

    if (!activeLocation || activeLocation.source === 'live') {
      setCoords({ lat: liveLocation.lat, lng: liveLocation.lng })
      const name = liveLocation.name || 'Your Live Location'
      setActiveLocationName(name)
      setLocation(liveLocation.name ? `${name}, ${liveLocation.countryCode || 'IN'}` : 'Detecting location name...')
      if (liveLocation.countryCode) setCountryCode(liveLocation.countryCode)
      fetchWeather(liveLocation.lat, liveLocation.lng)
    }
  }, [liveLocation, activeLocation])

  useEffect(() => {
    if (liveLocationStatus === 'error') {
      setLocation(liveLocationError?.message || 'Location access denied')
    }
  }, [liveLocationStatus, liveLocationError])

  const fetchWeather = async (lat, lng) => {
    try {
      const wRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true&timezone=auto`);
      const wData = await wRes.json();
      if (wData && wData.current_weather) {
        setWeather(`${wData.current_weather.temperature}°C, ${getWeatherDesc(wData.current_weather.weathercode)}`);
        setWeatherIcon(getWeatherIcon(wData.current_weather.weathercode));
        
        if (wData.timezone) {
          const now = new Date()
          setLocalTime(new Intl.DateTimeFormat('en-US', { timeZone: wData.timezone, timeStyle: 'short' }).format(now))
          setLocalDate(new Intl.DateTimeFormat('en-US', { timeZone: wData.timezone, dateStyle: 'medium' }).format(now))
        }
      }
    } catch (err) {}
  }

  // Initialize Map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return
    
    const initMap = async () => {
      const container = mapRef.current
      if (!container || container._leaflet_id) return
      
      const L = await import('leaflet')
      if (mapInstanceRef.current || !mapRef.current) return
      
      const map = L.map(mapRef.current).setView([15.4909, 73.8278], 11)
      mapInstanceRef.current = map

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map)

      if (coords) {
        map.setView([coords.lat, coords.lng], 13)
      }
    }
    initMap()

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [])

  // Sync coords to map
  useEffect(() => {
    if (mapInstanceRef.current && coords) {
      mapInstanceRef.current.flyTo([coords.lat, coords.lng], 13)
    }
  }, [coords])

  // Draw Zones
  useEffect(() => {
    if (!mapInstanceRef.current) return
    const L = window.L
    if (!L) return

    dbZones.forEach(zone => {
      const color = riskConfig[zone.risk]?.color || '#2ed573'
      L.circle([zone.latitude, zone.longitude], { color, fillColor: color, fillOpacity: 0.15, radius: 800 }).addTo(mapInstanceRef.current)
      L.circleMarker([zone.latitude, zone.longitude], { radius: 6, color, fillColor: color, fillOpacity: 0.8 }).addTo(mapInstanceRef.current)
        .bindPopup(`<strong>${zone.name}</strong><br/>Risk: ${zone.risk_level}`)
    })
  }, [dbZones])

  // Fetch Dashboard Data when coordinates change
  useEffect(() => {
    const loadDashboardData = async () => {
      if (!coords) return;
      
      // Prevent loop if coords/name haven't actually changed
      if (prevCoordsRef.current?.lat === coords.lat && 
          prevCoordsRef.current?.lng === coords.lng &&
          prevLocNameRef.current === activeLocationName) {
        return;
      }
      
      prevCoordsRef.current = coords;
      prevLocNameRef.current = activeLocationName;

      // Fetch User Stats (independent - don't block other calls)
      try {
        const { data } = await getUserStats()
        if (data && data.success) {
          setUserStats(prev => ({ ...prev, ...data.data }))
        }
      } catch (err) {
        console.warn("getUserStats failed:", err.message)
      }

      // Fetch Safety Score (non-blocking)
      getSafetyScore(activeLocationName, coords.lat, coords.lng, countryCode)
        .then(res => {
          if (res.data?.success) setSafetyScore(res.data.data.score)
        }).catch(() => {});

      // Fetch Live Crowd Status (independent)
      setCrowdLoading(true)
      try {
        const res = await getCrowdStatus(coords.lat, coords.lng)
        if (res.data?.success) {
          setCrowdStatus(res.data.data)
        } else {
          throw new Error("API failure")
        }
      } catch (err) {
        console.warn("Crowd API failed, using fallback", err.message)
        const hour = new Date().getHours()
        const factors = [0.05,0.03,0.02,0.02,0.05,0.10,0.20,0.35,0.45,0.50,0.55,0.60,0.75,0.70,0.60,0.65,0.70,0.85,0.95,1.00,0.90,0.75,0.55,0.30]
        const s = Math.round(factors[hour] * 100)
        const lvl = s > 80 ? 'Overcrowded' : s > 60 ? 'Crowded' : s > 40 ? 'Steady' : s > 20 ? 'Quiet' : 'Low'
        const clr = s > 80 ? '#ff4757' : s > 60 ? '#ffa502' : s > 40 ? '#ffc107' : '#2ed573'
        setCrowdStatus({ level: lvl, score: s, color: clr, venueCount: 0, timeMultiplier: Math.round(factors[hour]*100) })
      } finally {
        setCrowdLoading(false)
      }
    }
    loadDashboardData()
  }, [coords, activeLocationName, countryCode])

  const handleSearch = (val) => {
    setSearchQuery(val)
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current)
    
    if (!val.trim()) { 
      setSearchResults([]); 
      return; 
    }
    
    searchTimeoutRef.current = setTimeout(async () => {
      setIsSearching(true)
      try {
        const res = await searchLocation(val)
        if (res.data && res.data.success) {
          setSearchResults(res.data.data)
        }
      } catch (err) {} finally { setIsSearching(false) }
    }, 300)
  }

  const selectLocation = async (place) => {
    const lat = parseFloat(place.lat)
    const lng = parseFloat(place.lon)
    const name = place.display_name.split(',')[0]
    
    setCoords({ lat, lng })
    setActiveLocationName(name)
    updateLocation(lat, lng, place.display_name)
    setLocation(place.display_name)
    setSearchQuery(name)
    setSearchResults([])
    fetchWeather(lat, lng)

    // Update country code from search result so safety score uses correct country
    if (place.country_code) {
      setCountryCode(place.country_code.toUpperCase())
    }

    if (mapInstanceRef.current) {
      const L = await import('leaflet')
      if (destMarkerRef.current) mapInstanceRef.current.removeLayer(destMarkerRef.current)
      destMarkerRef.current = L.marker([lat, lng]).addTo(mapInstanceRef.current)
    }
  }

  const getRiskLabel = (score) => {
    if (score >= 75) return { label: 'Low Risk', color: 'var(--success)', cls: 'risk-low' }
    if (score >= 50) return { label: 'Moderate', color: 'var(--warning)', cls: 'risk-medium' }
    return { label: 'High Risk', color: 'var(--danger)', cls: 'risk-high' }
  }

  const risk = safetyScore ? getRiskLabel(safetyScore) : null

  return (
    <div className="dashboard animate-fadeIn">
      {/* Search Header */}
      <div className="dash-unified-header">
        <div className="search-box-wrapper">
          <div className="search-input-container">
            <MdSearch className="search-icon" />
            <input 
              type="text" 
              className="dash-search-input" 
              placeholder="Search destination to analyze safety..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
            />
            {isSearching && <div className="spinner-sm" />}
          </div>
          {searchResults.length > 0 && (
            <div className="search-results-dropdown animate-slideDown">
              {searchResults.map(res => (
                <div key={res.place_id} className="search-result-item" onClick={() => selectLocation(res)}>
                  <MdLocationOn className="res-icon" style={{ color: 'var(--primary)', marginRight: '8px' }} />
                  {res.display_name}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="dash-weather-badge">
          <div className="w-icon">{weatherIcon}</div>
          <div className="w-text">
            <p className="w-temp">{weather || 'Loading...'}</p>
            <p className="w-loc">Live in {activeLocationName}</p>
          </div>
          <div className="w-time">
             <p>{localTime}</p>
             <span>{localDate}</span>
          </div>
        </div>
      </div>

      <div className="dash-main-layout">
        {/* Left Side: Stats & Info */}
        <div className="dash-sidebar-col">
          {/* User Stats Row */}
          <div className="dash-mini-stats" style={{ marginBottom: 20 }}>
             <div className="stat-card-mini card">
                <div className="m-icon" style={{ background: 'rgba(255, 165, 2, 0.1)', color: '#ffa502' }}>
                   <MdFlightTakeoff />
                </div>
                <div>
                   <h3 style={{ margin: 0, fontSize: '1.2rem' }}>{userStats.trips}</h3>
                   <p style={{ margin: 0, fontSize: '0.65rem', color: 'var(--text-muted)' }}>Planned Trips</p>
                </div>
             </div>
             <Link to="/app/planner" className="stat-card-mini card" style={{ textDecoration: 'none', background: 'var(--primary)', border: 'none' }}>
                <div className="m-icon" style={{ background: 'rgba(255,255,255,0.2)', color: 'white' }}>
                   <MdAdd />
                </div>
                <div>
                   <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'white' }}>Generate</h3>
                   <p style={{ margin: 0, fontSize: '0.65rem', color: 'rgba(255,255,255,0.7)' }}>New Trip Plan</p>
                </div>
             </Link>
          </div>

          {/* Safety Score Card */}
          <div className="safety-score-card card">
            <div className="ss-content">
              <p className="ss-label">Current Location</p>
              <h2 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', margin: '4px 0 16px 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <MdLocationOn style={{ color: 'var(--primary)' }} /> {activeLocationName}
                {liveLocationStatus === 'tracking' && <span style={{ fontSize: '0.65rem', color: '#2ed573' }}>● LIVE</span>}
              </h2>
              {liveLocationStatus === 'error' && (
                <button type="button" onClick={refreshLiveLocation} style={{ marginBottom: '10px', padding: '5px 8px', borderRadius: '6px', border: '1px solid var(--primary)', background: 'transparent', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.7rem' }}>
                  Retry live location
                </button>
              )}
              <p className="ss-label">Safety Score</p>
              <div className="ss-score" style={{ color: risk?.color || 'var(--primary)' }}>
                {safetyScore}<span>/100</span>
              </div>
              <span className={`badge badge-${safetyScore >= 75 ? 'success' : safetyScore >= 50 ? 'warning' : 'danger'}`}>
                {risk?.label || 'Calculating...'}
              </span>
            </div>
            <div className="ss-ring-mini">
              <svg viewBox="0 0 100 100" width="80" height="80">
                <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8"/>
                <circle cx="50" cy="50" r="40" fill="none" stroke={risk?.color || 'var(--primary)'} strokeWidth="8"
                  strokeDasharray={`${2 * Math.PI * 40}`}
                  strokeDashoffset={`${2 * Math.PI * 40 * (1 - (safetyScore || 0) / 100)}`}
                  transform="rotate(-90 50 50)"
                />
              </svg>
            </div>
          </div>

            {/* Crowd Status Card */}
            <div className="card crowd-status-card">
              <div className="crowd-header">
                <p className="ss-label">Live Crowd Status</p>
                <span className="live-pulse">LIVE</span>
              </div>
              <div className="crowd-content">
                <div className="crowd-info">
                  <h3 style={{ color: crowdStatus.color }}>{crowdLoading ? '...' : crowdStatus.level}</h3>
                  <p>
                    {crowdStatus.venueCount !== null && crowdStatus.venueCount !== undefined
                      ? `${crowdStatus.venueCount} venues nearby · ${crowdStatus.timeMultiplier ?? '--'}% time factor`
                      : 'Based on local venue density'
                    }
                  </p>
                </div>
                <div className="crowd-visual">
                  <div className="crowd-bar-bg">
                    <div 
                      className="crowd-bar-fill" 
                      style={{ 
                        width: `${crowdStatus.score}%`, 
                        background: crowdStatus.color,
                        boxShadow: `0 0 10px ${crowdStatus.color}`
                      }} 
                    />
                  </div>
                  <div className="crowd-icons">
                    <MdGroup style={{ color: crowdStatus.score > 20 ? crowdStatus.color : '#475569' }} />
                    <MdGroup style={{ color: crowdStatus.score > 50 ? crowdStatus.color : '#475569' }} />
                    <MdGroup style={{ color: crowdStatus.score > 80 ? crowdStatus.color : '#475569' }} />
                  </div>
                </div>
              </div>
            </div>

          {/* Planned Trips Sidebar Card */}
            <div className="card planned-trips-sidebar animate-fadeInUp" style={{ marginTop: 20 }}>
               <div className="pt-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
                  <p className="ss-label" style={{ margin: 0 }}>Planned Trips</p>
                  <Link to="/app/planner" style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 600 }}>View All</Link>
               </div>
               <div className="pt-list" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {plannedTrips.length > 0 ? plannedTrips.map(trip => (
                     <Link key={trip.id} to="/app/planner" className="pt-item" style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        padding: '10px',
                        background: 'rgba(255,255,255,0.03)',
                        borderRadius: '8px',
                        textDecoration: 'none',
                        border: '1px solid rgba(255,255,255,0.05)'
                     }}>
                        <div style={{ flex: 1 }}>
                           <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{trip.destination}</p>
                           <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-muted)' }}>{trip.start_date}</p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                           <p style={{ margin: 0, fontSize: '0.8rem', fontWeight: 800, color: trip.safety_score >= 70 ? 'var(--success)' : 'var(--warning)' }}>
                              {trip.safety_score}%
                           </p>
                           <p style={{ margin: 0, fontSize: '0.6rem', color: 'var(--text-muted)' }}>Safe</p>
                        </div>
                     </Link>
                  )) : (
                     <div style={{ textAlign: 'center', padding: '10px 0' }}>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No upcoming trips planned</p>
                        <Link to="/app/planner" className="btn btn-primary" style={{ fontSize: '0.7rem', padding: '4px 10px', marginTop: 8 }}>Plan a Trip</Link>
                     </div>
                  )}
               </div>
            </div>

        </div>

        {/* Center/Right: Large Map */}
        <div className="dash-map-col">
          <div className="dash-map-header">
             <h2>Safety Situation for <span>{activeLocationName}</span></h2>
             <p>{location}</p>
          </div>
          <div className="card map-card-unified">
            <div ref={mapRef} className="unified-map-container" />
            <div className="map-overlay-info">
              <MdLocationOn /> {location}
            </div>
          </div>
          
          <div className="dash-quick-actions-row">
             <Link to="/app/sos" className="action-btn-sos"><MdSos /> EMERGENCY SOS</Link>
             <Link to="/app/risk" className="action-btn-risk"><MdAnalytics /> DEEP ANALYSIS</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
