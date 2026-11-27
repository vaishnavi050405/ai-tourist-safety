import React, { useState, useEffect, useRef, useMemo } from 'react'
import api, { searchLocation } from '../services/api'
import { useLocation } from '../context/LocationContext'
import { MdLocationOn, MdSearch, MdMyLocation, MdExplore } from 'react-icons/md'
import './NearbyPlaces.css'

export default function NearbyPlaces() {
  const { activeLocation, updateLocation, liveLocation, refreshLiveLocation } = useLocation()
  const [location, setLocation] = useState({ lat: activeLocation?.lat || 28.7041, lng: activeLocation?.lng || 77.1025 })
  const [locationName, setLocationName] = useState(activeLocation?.name || 'New Delhi, India')
  const [nearbyPlaces, setNearbyPlaces] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [error, setError] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [searchCity, setSearchCity] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const [selectedPlace, setSelectedPlace] = useState(null)
  const detailMapRef = useRef(null)
  const detailMapInstanceRef = useRef(null)
  const searchTimeoutRef = useRef(null)
  const placesCacheRef = useRef(new Map())

  const categories = [
    { id: 'all', label: '✨ All', icon: '✨' },
    { id: 'temple', label: '🛕 Temples', icon: '🛕' },
    { id: 'park', label: '🌳 Parks', icon: '🌳' },
    { id: 'shopping', label: '🛍️ Shopping', icon: '🛍️' },
    { id: 'restaurant', label: '🍽️ Restaurants', icon: '🍽️' },
    { id: 'hotel', label: '🏨 Hotels', icon: '🏨' },
  ]

  useEffect(() => {
    if (!activeLocation) {
      detectLocation()
    }
  }, [])

  useEffect(() => {
    if (!liveLocation?.lat || !liveLocation?.lng) return
    if (!activeLocation || activeLocation.source === 'live') {
      setLocation({ lat: liveLocation.lat, lng: liveLocation.lng })
      setLocationName(liveLocation.name || 'Current Location')
    }
  }, [liveLocation, activeLocation])

  useEffect(() => {
    if (location.lat && location.lng) {
      fetchNearbyPlaces()
    }
  }, [location, selectedCategory, searchTerm])

  const detectLocation = () => {
    refreshLiveLocation()
  }

  const fetchNearbyPlaces = async () => {
    const requestLocation = location
    const cacheKey = JSON.stringify({ requestLocation, locationName, searchTerm, selectedCategory })
    const cachedPlaces = placesCacheRef.current.get(cacheKey)
    if (cachedPlaces) {
      setNearbyPlaces(cachedPlaces)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    try {
      console.log('Fetching real places for:', locationName, selectedCategory)
      const endpoint = selectedCategory === 'all' && !searchTerm
        ? `/safety/cities/${encodeURIComponent(locationName)}/popular-places`
        : '/safety/places'
      const response = await api.get(endpoint, {
        params: {
          lat: requestLocation.lat,
          lng: requestLocation.lng,
          city: searchTerm ? searchCity : locationName,
          search: searchTerm || undefined,
          category: selectedCategory === 'all' ? undefined : selectedCategory,
          sort: 'popularity'
        }
      })
      const places = response.data.data || response.data.places || []
      placesCacheRef.current.set(cacheKey, places)
      setNearbyPlaces(places)
      if (!places.length && response.data.message) setError(response.data.message)
    } catch (error) {
      console.error('Error fetching nearby places:', error)
      setError('Failed to load nearby places. Please check your connection.')
      setNearbyPlaces([])
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (val) => {
    setSearchQuery(val)
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current)
    if (!val.trim()) { setSearchResults([]); return; }

    searchTimeoutRef.current = setTimeout(async () => {
      setIsSearching(true)
      try {
        const res = await searchLocation(val)
        if (res.data && res.data.success) {
          setSearchResults(res.data.data)
        }
      } catch (err) {
        console.error('Search failed', err)
      } finally {
        setIsSearching(false)
      }
    }, 300)
  }

  const handleSearchSubmit = (event) => {
    if (event.key !== 'Enter' || !searchQuery.trim()) return
    setSearchCity('')
    setSearchTerm(searchQuery.trim())
    setSearchResults([])
  }

  const selectLocation = (place) => {
    const lat = parseFloat(place.lat)
    const lng = parseFloat(place.lon)
    const name = place.display_name.split(',')[0]
    const placeTypes = ['city', 'town', 'village', 'municipality', 'county', 'state', 'country']
    const isSpecificPlace = !placeTypes.includes(place.type)
    setLocation({ lat, lng })
    const cityFromAddress = place.address?.city || place.address?.town || place.address?.municipality || ''
    setLocationName(isSpecificPlace ? cityFromAddress || name : name)
    setSearchCity(isSpecificPlace ? cityFromAddress : '')
    setSearchTerm(isSpecificPlace ? name : '')
    updateLocation(lat, lng, place.display_name)
    setSearchQuery('')
    setSearchResults([])
  }

  useEffect(() => {
    if (activeLocation) {
      setLocation({ lat: activeLocation.lat, lng: activeLocation.lng })
      setLocationName(activeLocation.name.split(',')[0])
    }
  }, [activeLocation])

  useEffect(() => {
    if (!selectedPlace?.lat || !selectedPlace?.lng || !detailMapRef.current) return

    let isMounted = true
    import('leaflet').then(({ default: L }) => {
      if (!isMounted || !detailMapRef.current) return

      const map = L.map(detailMapRef.current).setView([
        Number(selectedPlace.lat),
        Number(selectedPlace.lng)
      ], 14)
      detailMapInstanceRef.current = map

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(map)

      L.marker([Number(selectedPlace.lat), Number(selectedPlace.lng)])
        .addTo(map)
        .bindPopup(selectedPlace.title)
        .openPopup()
    })

    return () => {
      isMounted = false
      if (detailMapInstanceRef.current) {
        detailMapInstanceRef.current.remove()
        detailMapInstanceRef.current = null
      }
    }
  }, [selectedPlace])

  const getRatingColor = (rating) => {
    if (rating >= 4.8) return '#10b981'
    if (rating >= 4.3) return '#06b6d4'
    if (rating >= 4.0) return '#f59e0b'
    if (rating >= 3.0) return '#3b82f6'
    return '#6b7280'
  }

  const displayedPlaces = useMemo(() => {
    return nearbyPlaces.filter(place => {
      if (!place || !place.title) return false
      const title = place.title.toLowerCase()
      const cat = place.category || ''
      const label = (place.categoryLabel || '').toLowerCase()

      // Reject non-tourist / unwanted institutions across all views
      if (/university|college|vidyalaya|sanstha|campus|polytechnic|\biti\b|hostel|hospital|clinic|doctors|dispensary|nursing_home|pramilatai|cpr hospital|police station|police thana|bank\b|\batm\b|courthouse|fire_station|graveyard|crematorium/i.test(title)) {
        return false
      }

      if (selectedCategory === 'temple') {
        const isTemple = cat === 'temple' || /mandir|temple|devasthan|devalay|sansthan|shrine|masjid|church|gurudwara|dargah|ashram|worship/i.test(`${title} ${label}`)
        const notTemple = /restaurant|cafe|bar|pub|hotel|hospital|university|college|school|park|garden/i.test(title)
        return isTemple && !notTemple
      }
      if (selectedCategory === 'park') {
        const isPark = cat === 'park' || /park|garden|udyan|lake|dam|waterfall|falls|sanctuary|talav|chowpatty|promenade|botanical|nature/i.test(`${title} ${label}`)
        const notPark = /restaurant|cafe|bar|pub|hotel|temple|mandir|hospital|university|college|school/i.test(title)
        return isPark && !notPark
      }
      if (selectedCategory === 'restaurant') {
        if (cat !== 'restaurant') return false
        return !/mandir|temple|masjid|church|park|garden|lake|dam|hotel\b|lodge|resort|hospital|university|college|school/i.test(title)
      }
      if (selectedCategory === 'shopping') {
        return cat === 'shopping' || /mall|bazaar|market|shopping|supermarket|store|centre|plaza/i.test(`${title} ${label}`)
      }
      if (selectedCategory === 'hotel') {
        return cat === 'hotel' || /hotel|resort|guest house|motel|homestay|lodging/i.test(`${title} ${label}`)
      }
      return true
    }).sort((a, b) => {
      // 1. Popularity score (curated/iconic first: 90-100)
      const popA = Number(a.popularityScore || 0)
      const popB = Number(b.popularityScore || 0)
      if (Math.abs(popB - popA) >= 5) return popB - popA

      // 2. High rating first (5.0 > 4.9 > 4.8 ...)
      const ratingA = Number(a.rating || 0)
      const ratingB = Number(b.rating || 0)
      if (Math.abs(ratingB - ratingA) >= 0.1) return ratingB - ratingA

      // 3. Review count
      const revA = Number(a.reviews || a.visitorCount || 0)
      const revB = Number(b.reviews || b.visitorCount || 0)
      if (revA !== revB) return revB - revA

      // 4. Distance proximity
      const distA = a.distance != null ? Number(a.distance) : 999999
      const distB = b.distance != null ? Number(b.distance) : 999999
      return distA - distB
    })
  }, [nearbyPlaces, selectedCategory])

  return (
    <div className="nearby-places-container animate-fadeIn">
      <div className="places-header">
        <div className="header-top">
          <h1><MdExplore /> Popular Places in {locationName}</h1>
          <div className="location-info">
            <MdLocationOn className="loc-icon" />
            <span>{locationName}</span>
            <button className="detect-btn" onClick={detectLocation} title="Detect My Location">
              <MdMyLocation />
            </button>
          </div>
        </div>
        <p>Discover famous landmarks, temples, forts, waterfalls, dams, and shopping hubs</p>
      </div>

      <div className="nearby-search-section">
        <div className="nearby-search-bar">
          <MdSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search places ..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            onKeyDown={handleSearchSubmit}
          />
          {isSearching && <div className="spinner-sm" />}
        </div>

        {searchResults.length > 0 && (
          <div className="nearby-search-dropdown">
            {searchResults.map((res, i) => (
              <div key={i} className="search-res-item" onClick={() => selectLocation(res)}>
                <MdLocationOn />
                {res.display_name}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="places-controls">
        <div className="control-section">
          <label className="control-label">📂 Select Category:</label>
          <div className="category-buttons">
            {categories.map(cat => (
              <button
                key={cat.id}
                className={`category-btn ${selectedCategory === cat.id ? 'active' : ''}`}
                onClick={() => {
                  if (selectedCategory !== cat.id) {
                    setSelectedCategory(cat.id)
                    setNearbyPlaces([])
                    setLoading(true)
                  }
                }}
              >
                <span className="cat-icon">{cat.icon}</span>
                <span className="cat-name">{cat.label.split(' ')[1]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="error-message animate-shake">
          ⚠️ {error}
        </div>
      )}

      {loading ? (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading famous places in {locationName}...</p>
        </div>
      ) : displayedPlaces.length > 0 ? (
        <div className="places-grid">
          {displayedPlaces.map((place, idx) => (
            <div key={place.id || idx} className="place-card">
              <div className="place-card-header">
                <div className="place-title-section">
                  <h3 className="place-title">{place.title}</h3>
                  {place.popularityScore && <span className="top-choice-badge">🏆 POPULAR</span>}
                </div>
                {place.rating != null && (
                  <div className="place-rating-pill" style={{ backgroundColor: getRatingColor(place.rating) }}>
                    ⭐ {Number(place.rating).toFixed(1)}
                  </div>
                )}
              </div>

              {place.whyPopular && (
                <p className="place-why-popular">{place.whyPopular}</p>
              )}

              {place.rating != null && (
                <div className="rating-section">
                  <div className="stars">
                    {[...Array(5)].map((_, i) => (
                      <span key={i} className={`star ${i < Math.round(place.rating) ? 'filled' : 'empty'}`} style={{ color: i < Math.round(place.rating) ? getRatingColor(place.rating) : '#d1d5db' }}>⭐</span>
                    ))}
                  </div>
                  {place.reviews != null && <span className="review-count">{place.reviews.toLocaleString()} reviews</span>}
                </div>
              )}

              <div className="place-metrics">
                {place.distance != null && (
                  <div className="metric">
                    <span className="metric-icon">📍</span>
                    <span className="metric-label">Distance:</span>
                    <span className="metric-value">{place.distance} km</span>
                  </div>
                )}
                {place.categoryLabel && (
                  <div className="metric">
                    <span className="metric-icon">🏷️</span>
                    <span className="metric-label">Type:</span>
                    <span className="metric-value">{place.categoryLabel}</span>
                  </div>
                )}
                {place.visitorBadge && (
                  <div className="metric">
                    <span className="metric-icon">🔥</span>
                    <span className="metric-label">Footfall:</span>
                    <span className="metric-value">{place.visitorBadge}</span>
                  </div>
                )}
                {place.source && (
                  <div className="metric">
                    <span className="metric-icon">🗺️</span>
                    <span className="metric-label">Source:</span>
                    <span className="metric-value">{place.source}</span>
                  </div>
                )}
              </div>

              <div className="place-details">
                {place.address && (
                  <div className="detail-item">
                    <span className="detail-icon">📮</span>
                    <span className="detail-text">{place.address}</span>
                  </div>
                )}
                {place.bestTime && (
                  <div className="detail-item">
                    <span className="detail-icon">🌅</span>
                    <span className="detail-text"><strong>Best Time:</strong> {place.bestTime}</span>
                  </div>
                )}
                {place.opening_hours && (
                  <div className="detail-item">
                    <span className="detail-icon">🕐</span>
                    <span className="detail-text">{place.opening_hours}</span>
                  </div>
                )}
              </div>

              <div className="place-actions">
                <button className="action-btn primary" onClick={() => setSelectedPlace(place)}>View Details</button>
                <button className="action-btn secondary">💾 Save</button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <p className="empty-icon">😔</p>
          <p className="empty-text">No famous places found in {locationName}</p>
          <p className="empty-subtext">Try selecting another city or category</p>
        </div>
      )}

      {selectedPlace && (
        <div className="modal-overlay" onClick={() => setSelectedPlace(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedPlace(null)}>✕</button>

            <div className="modal-body">
              <h2 className="modal-title">{selectedPlace.title}</h2>
              <p className="modal-subtitle">{selectedPlace.categoryLabel || 'Place'} · {selectedPlace.city || locationName}</p>

              <div className="modal-metrics">
                {selectedPlace.distance != null && (
                  <div className="modal-metric">
                    <span className="modal-metric-icon">📍</span>
                    <span className="modal-metric-val">{selectedPlace.distance} km</span> away
                  </div>
                )}
                {selectedPlace.reviews != null && (
                  <div className="modal-metric">
                    <span className="modal-metric-icon">💬</span>
                    <span className="modal-metric-val">{selectedPlace.reviews.toLocaleString()}</span> reviews
                  </div>
                )}
                {selectedPlace.rating != null && (
                  <div className="modal-metric">
                    <span className="modal-metric-icon">⭐</span>
                    <span className="modal-metric-val">{Number(selectedPlace.rating).toFixed(1)}</span> / 5.0
                  </div>
                )}
                {selectedPlace.visitorBadge && (
                  <div className="modal-metric">
                    <span className="modal-metric-icon">🔥</span>
                    <span className="modal-metric-val">{selectedPlace.visitorBadge}</span>
                  </div>
                )}
              </div>

              {selectedPlace.whyPopular && (
                <div className="modal-why-popular">
                  <span className="why-popular-badge">✨ Why It's Famous</span>
                  <p>{selectedPlace.whyPopular}</p>
                </div>
              )}

              <div className="place-map" ref={detailMapRef} aria-label={`Map showing ${selectedPlace.title}`} />
              <a className="directions-btn" href={`https://www.google.com/maps/dir/?api=1&destination=${selectedPlace.lat},${selectedPlace.lng}`} target="_blank" rel="noreferrer">🧭 Get Directions</a>

              <div className="modal-details-grid">
                <div className="detail-group">
                  <h4 className="detail-group-title">📍 Location & Contact</h4>
                  {selectedPlace.address && (
                    <div className="detail-item">
                      <span className="detail-icon">📮</span>
                      <span className="detail-text"><strong>Address:</strong> {selectedPlace.address}</span>
                    </div>
                  )}
                  {selectedPlace.phone && (
                    <div className="detail-item">
                      <span className="detail-icon">📞</span>
                      <span className="detail-text"><strong>Phone:</strong> {selectedPlace.phone}</span>
                    </div>
                  )}
                  {selectedPlace.website && (
                    <div className="detail-item">
                      <span className="detail-icon">🌐</span>
                      <span className="detail-text"><strong>Website:</strong> <a href={selectedPlace.website} target="_blank" rel="noreferrer" style={{ color: '#06b6d4' }}>Visit Site</a></span>
                    </div>
                  )}
                </div>

                <div className="detail-group">
                  <h4 className="detail-group-title">🕒 Timing & Cost</h4>
                  {selectedPlace.opening_hours && (
                    <div className="detail-item">
                      <span className="detail-icon">🕐</span>
                      <span className="detail-text"><strong>Open/Close:</strong> {selectedPlace.opening_hours}</span>
                    </div>
                  )}
                  {selectedPlace.bestTime && (
                    <div className="detail-item">
                      <span className="detail-icon">🌅</span>
                      <span className="detail-text"><strong>Best Time:</strong> {selectedPlace.bestTime}</span>
                    </div>
                  )}
                  {selectedPlace.timeNeeded && (
                    <div className="detail-item">
                      <span className="detail-icon">⌛</span>
                      <span className="detail-text"><strong>Time Needed:</strong> {selectedPlace.timeNeeded}</span>
                    </div>
                  )}
                  <div className="detail-item">
                    <span className="detail-icon">🎟️</span>
                    <span className="detail-text"><strong>Fees/Ticket:</strong> {selectedPlace.fee || 'Free entry'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
