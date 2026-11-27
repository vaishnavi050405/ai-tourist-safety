import { useEffect, useRef, useState } from 'react'
import { MdSearch, MdLayers, MdMyLocation, MdWarning, MdShield, MdInfo, MdClose } from 'react-icons/md'
import { useLocation } from '../context/LocationContext'
import './SafetyMap.css'

// We will fetch zones dynamically from backend
import { getHazardZones } from '../services/api'

const riskConfig = {
  low: { color: '#2ed573', label: 'Low Risk', icon: <MdShield /> },
  medium: { color: '#ffc107', label: 'Moderate', icon: <MdWarning /> },
  high: { color: '#ff4757', label: 'High Risk', icon: <MdWarning /> },
}

const getWeatherDesc = (code) => {
  const codes = {
    0: 'Clear Sky',
    1: 'Mainly Clear', 2: 'Partly Cloudy', 3: 'Overcast',
    45: 'Foggy', 48: 'Rime Fog',
    51: 'Light Drizzle', 53: 'Moderate Drizzle', 55: 'Dense Drizzle',
    61: 'Slight Rain', 63: 'Moderate Rain', 65: 'Heavy Rain',
    71: 'Slight Snow', 73: 'Moderate Snow', 75: 'Heavy Snow',
    95: 'Thunderstorm',
  }
  return codes[code] || 'Cloudy'
}

export default function SafetyMap() {
  const { liveLocation, refreshLiveLocation } = useLocation()
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const searchTimeoutRef = useRef(null)
  const destMarkerRef = useRef(null)
  const dynMarkerRef = useRef(null)
  const [selectedZone, setSelectedZone] = useState(null)
  const [filter, setFilter] = useState('all')
  const [dbZones, setDbZones] = useState([])
  const facilitiesLayerRef = useRef(null)
  const [currentConditions, setCurrentConditions] = useState(null)

  useEffect(() => {
    // Fetch live zones from database
    const loadZones = async () => {
      try {
        const { data } = await getHazardZones()
        if (data && data.success) {
          // Map backend schema to frontend expectation
          const mapped = data.data.map(z => ({
            id: z.id,
            name: z.name,
            lat: parseFloat(z.latitude),
            lng: parseFloat(z.longitude),
            risk: z.risk_level === 'moderate' ? 'medium' : (z.risk_level === 'critical' ? 'high' : z.risk_level),
            desc: z.description || 'Verified Safety Zone'
          }))
          setDbZones(mapped)
        }
      } catch (err) {
        console.error('Failed to load hazard zones', err)
      }
    }
    loadZones()
  }, [])

  useEffect(() => {
    if (mapInstanceRef.current) return

    let isMounted = true

    const initMap = async () => {
      const L = await import('leaflet')
      if (!isMounted || !mapRef.current) return

      const map = L.map(mapRef.current).setView([15.4909, 73.8278], 11)
      mapInstanceRef.current = map

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map)

      facilitiesLayerRef.current = L.layerGroup().addTo(map)


      map.on('click', () => {
        if (dynMarkerRef.current) map.removeLayer(dynMarkerRef.current);
      });
    }

    initMap()

    return () => {
      isMounted = false
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (liveLocation?.lat && liveLocation?.lng && mapInstanceRef.current) {
      mapInstanceRef.current.setView([liveLocation.lat, liveLocation.lng], 13)
    }
  }, [liveLocation])

  // Render zones in a separate effect
  useEffect(() => {
    if (!mapInstanceRef.current || dbZones.length === 0) return

    const L = window.L // Leaflet should be on window after first import
    if (!L) return

    const map = mapInstanceRef.current

    // Clear previous zones if any (optional, but good for cleanup)
    // Actually Leaflet circles/markers aren't easily cleared without a layer group.
    // I'll wrap them in a layer group for better management.

    dbZones.forEach(zone => {
      const riskLevel = zone.risk || 'low'
      const color = riskConfig[riskLevel]?.color || '#2ed573'

      L.circle([zone.lat, zone.lng], {
        color,
        fillColor: color,
        fillOpacity: 0.2,
        radius: Math.floor(Math.random() * 500) + 500,
        weight: 2,
      }).addTo(map)

      const marker = L.circleMarker([zone.lat, zone.lng], {
        radius: 10,
        color,
        fillColor: color,
        fillOpacity: 0.9,
        weight: 2,
      }).addTo(map)

      marker.bindPopup(`
        <div style="font-family:Inter,sans-serif;min-width:200px">
          <strong style="color:#f0f2ff">${zone.name}</strong><br/>
          <span style="color:${color};font-weight:600">${riskConfig[riskLevel]?.label || 'Low Risk'}</span><br/>
          <p style="color:#a0a8c0;font-size:12px;margin-top:6px">${zone.desc}</p>
        </div>
      `)

      marker.on('click', () => setSelectedZone(zone))
    })
  }, [dbZones])

  const filtered = dbZones.filter(z =>
    (filter === 'all' || z.risk === filter) &&
    z.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleSearchChange = (e) => {
    const val = e.target.value
    setSearchQuery(val)

    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current)

    if (!val.trim()) {
      setSearchResults([])
      return
    }

    searchTimeoutRef.current = setTimeout(async () => {
      try {
        setIsSearching(true)
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(val)}&limit=5`)
        const data = await res.json()
        setSearchResults(data)
      } catch (err) {
        console.error('Search failed', err)
      } finally {
        setIsSearching(false)
      }
    }, 600)
  }

  const handleShowFacilities = async (type) => {
    if (!mapInstanceRef.current || !facilitiesLayerRef.current) return;
    const map = mapInstanceRef.current;
    const center = map.getCenter();

    facilitiesLayerRef.current.clearLayers();
    setIsSearching(true);

    try {
      const L = await import('leaflet');
      const amenity = type === 'medical' ? 'hospital|pharmacy' : 'fuel';
      const query = `[out:json];(node["amenity"~"${amenity}"](around:5000,${center.lat},${center.lng}););out 20;`;
      const res = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
      const data = await res.json();

      data.elements.forEach(el => {
        if (!el.tags || !el.tags.name) return;
        const color = type === 'medical' ? '#2ed573' : '#ffc107'; // green for medical, yellow for petrol
        const marker = L.circleMarker([el.lat, el.lon], {
          radius: 8,
          color: color,
          fillColor: color,
          fillOpacity: 0.9,
          weight: 2,
        });
        marker.bindPopup(`
          <div style="font-family:Inter,sans-serif;min-width:150px">
            <strong style="color:#f0f2ff">${el.tags.name}</strong><br/>
            <span style="color:${color};font-size:12px;">${type === 'medical' ? 'Medical Facility' : 'Petrol Pump'}</span>
          </div>
        `);
        facilitiesLayerRef.current.addLayer(marker);
      });
    } catch (err) {
      console.error("Failed to load facilities");
    } finally {
      setIsSearching(false);
    }
  }

  const handleSelectLocation = async (place) => {
    setSearchQuery(place.display_name.split(',')[0])
    setSearchResults([])

    const lat = parseFloat(place.lat)
    const lng = parseFloat(place.lon)

    localStorage.setItem('recentSearchedLocation', JSON.stringify({
      name: place.display_name.split(',')[0],
      fullName: place.display_name,
      lat,
      lng,
      timestamp: new Date().toISOString()
    }))

    if (mapInstanceRef.current) {
      const L = await import('leaflet')
      const map = mapInstanceRef.current

      map.flyTo([lat, lng], 14, { duration: 1.5 })

      if (destMarkerRef.current) {
        map.removeLayer(destMarkerRef.current)
      }
      if (dynMarkerRef.current) {
        map.removeLayer(dynMarkerRef.current)
      }

      destMarkerRef.current = L.marker([lat, lng]).addTo(map)
      destMarkerRef.current.bindPopup(`
        <div style="font-family:Inter,sans-serif;min-width:210px">
          <div style="margin-top: 4px; font-size: 13px; color: #a0a8c0;">
            Fetching weather & time...
          </div>
        </div>
      `).openPopup()

      try {
        const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true&timezone=auto`)
        const weatherData = await weatherRes.json()

        let weatherInfo = "Data unavailable"
        let localTime = "Unavailable"
        let localDate = "Unavailable"

        if (weatherData && weatherData.current_weather) {
          const desc = getWeatherDesc(weatherData.current_weather.weathercode)
          weatherInfo = `${weatherData.current_weather.temperature}°C, ${desc}`
        }

        if (weatherData && weatherData.timezone) {
          const tz = weatherData.timezone
          const now = new Date()
          localTime = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeStyle: 'short' }).format(now)
          localDate = new Intl.DateTimeFormat('en-US', { timeZone: tz, dateStyle: 'medium' }).format(now)
        }

        const locShortName = place.display_name.split(',').slice(0, 2).join(',')

        setCurrentConditions({
          locationName: locShortName,
          localDate,
          localTime,
          weatherInfo,
          lat,
          lng
        })

        destMarkerRef.current.getPopup().setContent(`
          <div style="font-family:Inter,sans-serif;min-width:220px;display:flex;flex-direction:column;gap:8px;font-size:13px;color:#d1d5db;">
            <div><span style="color:#a0a8c0">Location:</span> <strong style="color:#f0f2ff">${locShortName}</strong></div>
            <div><span style="color:#a0a8c0">Date:</span> <strong style="color:#f0f2ff">${localDate}</strong></div>
            <div><span style="color:#a0a8c0">Local Time:</span> <strong style="color:#f0f2ff">${localTime}</strong></div>
            <div><span style="color:#a0a8c0">Weather:</span> <strong style="color:#f0f2ff">${weatherInfo}</strong></div>
          </div>
        `)
      } catch (err) {
        destMarkerRef.current.getPopup().setContent(`
          <div style="font-family:Inter,sans-serif;min-width:210px">
            <div style="font-size: 13px; color: #ff4757;">Failed to load location data.</div>
          </div>
        `)
      }
    }
  }

  return (
    <div className="safety-map-page animate-fadeIn">
      <div className="section-header">
        <h1 className="section-title">🗺️ Safety Map</h1>
        <p className="section-subtitle">Real-time hazard zones and safe routes in your area</p>
      </div>

      <div className="map-layout">
        {/* Sidebar */}
        <div className="map-sidebar">
          {/* Search */}
          <div className="map-search" style={{ display: 'flex', gap: '8px' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <MdSearch className="ms-icon" />
              <input
                type="text"
                className="form-input"
                placeholder="Search destination or zone..."
                value={searchQuery}
                onChange={handleSearchChange}
                style={{ paddingLeft: '40px', width: '100%' }}
              />
              {isSearching && <div className="search-loading">Searching map...</div>}
              {searchResults.length > 0 && (
                <div className="dest-options">
                  {searchResults.map(res => (
                    <div key={res.place_id} className="dest-option-item" onClick={() => handleSelectLocation(res)}>
                      {res.display_name}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button
              className="btn btn-secondary"
              title="Use My Current Location"
              style={{ padding: '0 14px', flexShrink: 0 }}
              onClick={() => {
                refreshLiveLocation()
                if (liveLocation?.lat && liveLocation?.lng && mapInstanceRef.current) {
                  mapInstanceRef.current.flyTo([liveLocation.lat, liveLocation.lng], 14, { duration: 1.5 })
                }
              }}
            >
              <MdMyLocation size={20} />
            </button>
          </div>

          {/* Quick Find */}
          <div className="quick-find" style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
            <button className="btn btn-secondary btn-sm" style={{ flex: 1, padding: '8px 4px' }} onClick={() => handleShowFacilities('medical')}>
              🏥 Medical
            </button>
            <button className="btn btn-secondary btn-sm" style={{ flex: 1, padding: '8px 4px' }} onClick={() => handleShowFacilities('fuel')}>
              ⛽ Petrol Pump
            </button>
            <button className="btn btn-secondary btn-sm" style={{ padding: '8px', flexShrink: 0, color: '#ff4757' }} onClick={() => facilitiesLayerRef.current?.clearLayers()} title="Clear Map">
              <MdClose size={18} />
            </button>
          </div>

          {/* Filters */}
          <div className="map-filters">
            {['all', 'low', 'medium', 'high'].map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`filter-btn ${filter === f ? 'filter-active' : ''}`}>
                {f === 'all' ? 'All' : riskConfig[f].label}
              </button>
            ))}
          </div>

          {/* Current Conditions Card */}
          {currentConditions && (
            <div style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', padding: '16px', border: '1px solid var(--border)', marginTop: '8px' }}>
              <p style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '12px' }}>Live Conditions</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                  <span style={{ color: 'var(--primary)' }}>📍</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 600, lineHeight: 1.3 }}>{currentConditions.locationName}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: 'var(--warning)' }}>📅</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{currentConditions.localDate}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: 'var(--success)' }}>⏰</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{currentConditions.localTime}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: 'var(--danger)' }}>☁️</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{currentConditions.weatherInfo}</span>
                </div>
              </div>
              <button
                className="btn btn-primary btn-sm"
                style={{ width: '100%', marginTop: '14px', fontSize: '0.75rem' }}
                onClick={() => {
                  const saved = JSON.parse(localStorage.getItem('savedLocations') || '[]');
                  if (!saved.find(s => s.locationName === currentConditions.locationName)) {
                    localStorage.setItem('savedLocations', JSON.stringify([...saved, currentConditions]));
                    alert('Location saved successfully!');
                  }
                }}
              >
                💾 Save This Location
              </button>
            </div>
          )}

          {/* Saved Locations List */}
          {(() => {
            const saved = JSON.parse(localStorage.getItem('savedLocations') || '[]');
            if (saved.length === 0) return null;
            return (
              <div style={{ marginTop: '10px' }}>
                <p style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px' }}>Saved Locations</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {saved.map((loc, i) => (
                    <div key={i} className="zone-item" style={{ padding: '8px 10px' }}>
                      <span style={{ color: 'var(--primary)', fontSize: '0.9rem' }}>📍</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{loc.locationName}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Zone List */}
          <div className="zone-list">
            {filtered.map(zone => {
              const rc = riskConfig[zone.risk]
              return (
                <div key={zone.id}
                  className={`zone-item ${selectedZone?.id === zone.id ? 'zone-selected' : ''}`}
                  onClick={() => setSelectedZone(zone)}
                >
                  <div className="zone-dot" style={{ background: rc.color }} />
                  <div className="zone-info">
                    <p className="zone-name">{zone.name}</p>
                    <p className="zone-risk" style={{ color: rc.color }}>{rc.label}</p>
                  </div>
                  <MdInfo className="zone-info-icon" />
                </div>
              )
            })}
          </div>

          {/* Legend */}
          <div className="map-legend">
            <p className="legend-title">Legend</p>
            {Object.entries(riskConfig).map(([key, val]) => (
              <div key={key} className="legend-item">
                <div className="legend-dot" style={{ background: val.color }} />
                <span>{val.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Map Container */}
        <div className="map-wrapper">
          <div ref={mapRef} className="leaflet-map" />
          {selectedZone && (
            <div className="zone-detail-overlay">
              <div className="zone-detail-card">
                <div className="zone-detail-header">
                  <span className="zone-detail-dot"
                    style={{ background: riskConfig[selectedZone.risk].color }} />
                  <p className="zone-detail-name">{selectedZone.name}</p>
                </div>
                <span className="badge"
                  style={{
                    background: `${riskConfig[selectedZone.risk].color}22`,
                    color: riskConfig[selectedZone.risk].color
                  }}>
                  {riskConfig[selectedZone.risk].label}
                </span>
                <p className="zone-detail-desc">{selectedZone.desc}</p>
                <button className="btn btn-secondary btn-sm" onClick={() => setSelectedZone(null)}>Close</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
