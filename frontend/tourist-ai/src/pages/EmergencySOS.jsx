import { useState, useEffect, useRef } from 'react'
import { useLocation } from '../context/LocationContext'
import {
  MdSos, MdLocationOn, MdPhone, MdMessage, MdLocalHospital,
  MdLocalPolice, MdFireExtinguisher, MdCheck, MdClose
} from 'react-icons/md'
import { sendSOS, getNearbyHelp, getSupportMessages, sendSupportMessage } from '../services/api'
import './EmergencySOS.css'

const emergencyContacts = [
  { name: 'Police', number: '100', icon: <MdLocalPolice />, color: '#6c63ff' },
  { name: 'Ambulance', number: '108', icon: <MdLocalHospital />, color: '#2ed573' },
  { name: 'Fire', number: '101', icon: <MdFireExtinguisher />, color: '#ff4757' },
  { name: 'Tourist Help', number: '1800-111-363', icon: <MdPhone />, color: '#ffc107' },
]

const emergencyFallback = [
  { name: 'Police emergency', type: 'Police', dist: 'Call for nearest unit', phone: '100' },
  { name: 'Ambulance emergency', type: 'Hospital', dist: 'Call for nearest unit', phone: '108' },
  { name: 'Fire emergency', type: 'Fire Station', dist: 'Call for nearest unit', phone: '101' },
]

// Removed hardcoded nearbyHelp - it is now dynamic

export default function EmergencySOS() {
  const { activeLocation } = useLocation()
  const [sosState, setSosState] = useState('idle') // idle | sending | sent | cancelled
  const [countdown, setCountdown] = useState(5)
  const [location, setLocation] = useState(activeLocation?.name || 'Detecting current location...')
  const [coords, setCoords] = useState(activeLocation ? { lat: activeLocation.lat, lng: activeLocation.lng } : null)
  const [nearbyHelp, setNearbyHelp] = useState([])
  const [supportMessages, setSupportMessages] = useState([])
  const [supportDraft, setSupportDraft] = useState('')
  const [supportError, setSupportError] = useState('')
  const [loadingSupport, setLoadingSupport] = useState(true)
  const [sendingSupport, setSendingSupport] = useState(false)
  const [loadingHelp, setLoadingHelp] = useState(true)
  const [savedLocations, setSavedLocations] = useState([])
  const [selectedLoc, setSelectedLoc] = useState(null) // null means current GPS
  const activeLocRef = useRef('current')
  const searchCacheRef = useRef({}) // { 'lat,lng': results }
  const debounceRef = useRef(null)
  const nearbyRequestRef = useRef(0)
  const supportCardRef = useRef(null)

  useEffect(() => {
    if (sosState === 'sent') {
      supportCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [sosState])

  useEffect(() => {
    let active = true
    const loadSupportMessages = async () => {
      try {
        const { data } = await getSupportMessages()
        if (active && data?.success) setSupportMessages(data.data)
      } catch {
        if (active) setSupportError('Unable to load messages from the safety team.')
      } finally {
        if (active) setLoadingSupport(false)
      }
    }

    loadSupportMessages()
    const interval = window.setInterval(loadSupportMessages, 4000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [])

  useEffect(() => {
    if (activeLocation && activeLocation.lat && activeLocation.lng) {
      const lat = activeLocation.lat
      const lng = activeLocation.lng
      setCoords({ lat, lng })
      setLocation(activeLocation.name)
      activeLocRef.current = activeLocation.name
      fetchNearbyForCoords(lat, lng, activeLocation.name)
    } else if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setCoords({ lat: latitude, lng: longitude });
          try {
            const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`);
            const data = await res.json();
            const locName = data.locality || data.city || data.principalSubdivision || 'Unknown';
            setLocation(`${locName}, ${data.countryName || ''} — ${latitude.toFixed(4)}°N, ${longitude.toFixed(4)}°E`);
            activeLocRef.current = "current"
            fetchNearbyForCoords(latitude, longitude, "current");
          } catch (error) {
            setLocation(`${latitude.toFixed(4)}°N, ${longitude.toFixed(4)}°E`);
            activeLocRef.current = "current"
            fetchNearbyForCoords(latitude, longitude, "current");
          }
        },
        () => {
          setLocation("Location access denied")
          setLoadingHelp(false)
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
      );
    } else {
      setLocation("Location not supported");
      setLoadingHelp(false)
    }

    // Load saved locations
    const saved = JSON.parse(localStorage.getItem('savedLocations') || '[]');
    setSavedLocations(saved);
  }, [activeLocation])

  const fetchNearbyForCoords = async (lat, lng, name) => {
    const cacheKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;
    const requestId = ++nearbyRequestRef.current;
    if (searchCacheRef.current[cacheKey]) {
      if (requestId === nearbyRequestRef.current) {
        setNearbyHelp(searchCacheRef.current[cacheKey]);
        setLoadingHelp(false);
      }
      return;
    }

    setLoadingHelp(true);

    try {
      const res = await getNearbyHelp(lat, lng);

      if (res.data && res.data.success && res.data.data) {
        const fetchedHelp = res.data.data;

        // Ignore only an older request; location labels can change while the
        // coordinates remain the same during reverse geocoding.
        if (requestId === nearbyRequestRef.current) {
          setNearbyHelp(fetchedHelp);
          searchCacheRef.current[cacheKey] = fetchedHelp;
        }
      } else {
        throw new Error('Failed to fetch nearby help from backend');
      }
    } catch (err) {
      console.error("Failed to load nearby emergency services", err);
      if (requestId === nearbyRequestRef.current) {
        setNearbyHelp(emergencyFallback);
      }
    } finally {
      if (requestId === nearbyRequestRef.current) {
        setLoadingHelp(false);
      }
    }
  }

  const handleLocationChange = (loc) => {
    setSelectedLoc(loc);
    activeLocRef.current = loc ? loc.locationName : 'current';

    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(() => {
      if (!loc) {
        if (coords) fetchNearbyForCoords(coords.lat, coords.lng, "current");
      } else {
        const lat = loc.lat || loc.latitude;
        const lng = loc.lng || loc.longitude;

        if (!lat || !lng) {
          alert("This saved location is missing coordinates. Please re-save it from the Safety Map.");
          return;
        }

        fetchNearbyForCoords(lat, lng, loc.locationName);
      }
    }, 400); // 400ms debounce
  }

  const startSOS = () => {
    setSosState('sending')
    let count = 5
    setCountdown(5)
    const cd = setInterval(() => {
      count -= 1
      setCountdown(count)
      if (count <= 0) {
        clearInterval(cd)
        setSosState('sent')

        // Log to database
        sendSOS({
          type: 'sos',
          latitude: coords?.lat || 0,
          longitude: coords?.lng || 0,
          address: location,
          message: 'Emergency SOS triggered from app'
        }).catch(err => console.error('Failed to log SOS', err))
      }
    }, 1000)
    // Store interval id to allow cancel
    window.__sosInterval = cd
  }

  const cancelSOS = () => {
    clearInterval(window.__sosInterval)
    setSosState('cancelled')
    setTimeout(() => setSosState('idle'), 2000)
  }

  const resetSOS = () => {
    setSosState('idle')
    setCountdown(5)
  }

  const sendMessageWithLocation = async () => {
    const message = supportDraft.trim()
    if (!message || sendingSupport) return

    const messageCoords = selectedLoc
      ? { lat: selectedLoc.lat ?? selectedLoc.latitude, lng: selectedLoc.lng ?? selectedLoc.longitude }
      : coords
    const placeName = selectedLoc?.locationName || location
    const coordinateText = messageCoords
      ? ` (${Number(messageCoords.lat).toFixed(6)}, ${Number(messageCoords.lng).toFixed(6)})`
      : ''

    setSendingSupport(true)
    setSupportError('')
    try {
      const { data } = await sendSupportMessage(`${message}\n\nLocation: ${placeName}${coordinateText}`)
      if (data?.success) {
        setSupportMessages(current => [...current, data.data])
        setSupportDraft('')
      }
    } catch (err) {
      setSupportError(err.response?.data?.message || 'Message could not be sent. Please try again.')
    } finally {
      setSendingSupport(false)
    }
  }

  return (
    <div className="sos-page animate-fadeIn">
      <div className="section-header">
        <h1 className="section-title">🚨 Emergency SOS</h1>
        <p className="section-subtitle">One-tap emergency alert to local authorities and your contacts</p>
      </div>

      <div className="sos-layout">
        {/* Big SOS Button Area */}
        <div className="sos-main-card card">
          <div className="sos-location">
            <MdLocationOn style={{ color: 'var(--primary)' }} />
            <span>{location}</span>
          </div>

          {/* Button */}
          <div className="sos-btn-area">
            {sosState === 'idle' && (
              <>
                <button id="sos-activate" className="sos-big-btn" onClick={startSOS}>
                  <div className="sos-btn-inner">
                    <MdSos className="sos-icon" />
                    <span>HOLD TO</span>
                    <span>SEND SOS</span>
                  </div>
                </button>
                <p className="sos-hint">Tap to send your GPS location to emergency services</p>
              </>
            )}

            {sosState === 'sending' && (
              <>
                <div className="sos-countdown-ring">
                  <svg viewBox="0 0 160 160" width="160" height="160">
                    <circle cx="80" cy="80" r="65" fill="none" stroke="rgba(255,71,87,0.15)" strokeWidth="12" />
                    <circle cx="80" cy="80" r="65" fill="none" stroke="#ff4757" strokeWidth="12"
                      strokeDasharray={`${2 * Math.PI * 65}`}
                      strokeDashoffset={`${2 * Math.PI * 65 * countdown / 5}`}
                      strokeLinecap="round" transform="rotate(-90 80 80)"
                      style={{ transition: 'stroke-dashoffset 1s linear', filter: 'drop-shadow(0 0 15px #ff4757)' }}
                    />
                    <text x="80" y="74" textAnchor="middle" fill="#ff4757" fontSize="42" fontWeight="900">{countdown}</text>
                    <text x="80" y="96" textAnchor="middle" fill="#a0a8c0" fontSize="13">seconds</text>
                  </svg>
                </div>
                <div className="sos-sending-info">
                  <p className="sos-sending-text">Sending SOS Alert in {countdown}s...</p>
                  <button className="btn btn-secondary" onClick={cancelSOS}>
                    <MdClose /> Cancel
                  </button>
                </div>
              </>
            )}

            {sosState === 'sent' && (
              <div className="sos-sent">
                <div className="sos-sent-icon">✓</div>
                <h3>SOS Alert Sent!</h3>
                <p>Emergency services have been notified.<br />Your GPS location has been shared.</p>
                <button className="btn btn-secondary btn-sm" onClick={resetSOS}>Reset</button>
              </div>
            )}

            {sosState === 'cancelled' && (
              <div className="sos-cancelled">
                <div className="sos-cancelled-icon"><MdCheck /></div>
                <p>SOS Cancelled</p>
              </div>
            )}
          </div>

          {/* Emergency Numbers */}
          <div className="sos-numbers">
            <p className="sos-numbers-title">Quick Dial</p>
            <div className="sos-numbers-grid">
              {emergencyContacts.map((c, i) => (
                <a key={i} href={`tel:${c.number}`} className="sos-contact-btn">
                  <div className="sos-contact-icon" style={{ background: `${c.color}22`, color: c.color }}>
                    {c.icon}
                  </div>
                  <div>
                    <p className="sc-name">{c.name}</p>
                    <p className="sc-num">{c.number}</p>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Nearby Help */}
        <div className="sos-sidebar">
          <div className="card">
            <div style={{ marginBottom: '16px' }}>
              <h3 className="chart-title" style={{ marginBottom: '12px' }}>🏥 Nearby Emergency Services</h3>

              {/* Location Selector */}
              {savedLocations.length > 0 && (
                <div className="loc-selector" style={{ marginBottom: '15px' }}>
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '6px', fontWeight: 600, textTransform: 'uppercase' }}>Select Search Area</p>
                  <select
                    className="form-input"
                    style={{ fontSize: '0.85rem', padding: '8px' }}
                    onChange={(e) => {
                      const idx = e.target.value;
                      handleLocationChange(idx === 'current' ? null : savedLocations[idx]);
                    }}
                  >
                    <option value="current">📍 Current Location (GPS)</option>
                    {savedLocations.map((loc, i) => (
                      <option key={i} value={i}>⭐ {loc.locationName}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="nearby-list">
              {loadingHelp ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>Finding nearby services...</div>
              ) : nearbyHelp.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>No services found nearby.</div>
              ) : (
                nearbyHelp.map((h, i) => {
                  let icon = <MdLocalHospital />;
                  if (h.type === 'Police') icon = <MdLocalPolice />;
                  if (h.type === 'Fire Station') icon = <MdFireExtinguisher />;
                  if (h.type === 'Petrol Pump') icon = <span style={{ fontSize: '1.1rem' }}>⛽</span>;
                  if (h.type === 'Medical') icon = <MdLocalHospital />;

                  return (
                    <div key={i} className="nearby-item">
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <div style={{ color: h.type === 'Police' ? 'var(--primary)' : h.type === 'Petrol Pump' ? 'var(--warning)' : 'var(--success)', fontSize: '1.2rem' }}>
                          {icon}
                        </div>
                        <div className="nearby-info">
                          <p className="nearby-name">{h.name}</p>
                          <p className="nearby-meta">
                            <span className={`badge badge-${h.type === 'Hospital' || h.type === 'Medical' ? 'success' : h.type === 'Police' ? 'primary' : 'warning'}`}>{h.type}</span>
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{h.dist}</span>
                          </p>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        {h.phone && (
                          <a href={`tel:${h.phone}`} className="badge badge-primary" style={{ textDecoration: 'none', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <MdPhone /> Call
                          </a>
                        )}
                        <span className="badge badge-success" style={{ fontSize: '0.72rem' }}>Open</span>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* SOS Message */}
          <div className="card sos-msg-card" ref={supportCardRef}>
            <h3 className="chart-title" style={{ marginBottom: 14 }}>Message the Safety Team</h3>
            <div className="sos-chat-history" aria-live="polite">
              {loadingSupport && <p className="sos-chat-empty">Loading conversation...</p>}
              {!loadingSupport && supportMessages.length === 0 && (
                <p className="sos-chat-empty">Send a message with your location. Team replies will appear here.</p>
              )}
              {supportMessages.map(message => (
                <article
                  className={`sos-chat-message ${message.sender_role === 'admin' ? 'sos-chat-message-admin' : 'sos-chat-message-tourist'}`}
                  key={message.id}
                >
                  <span>{message.sender_role === 'admin' ? 'Safety team' : 'You'}</span>
                  <p>{message.message}</p>
                  <time>{new Date(message.createdAt || message.created_at).toLocaleTimeString()}</time>
                </article>
              ))}
            </div>
            {supportError && <p className="sos-chat-error" role="alert">{supportError}</p>}
            <textarea
              className="sos-textarea"
              value={supportDraft}
              onChange={event => setSupportDraft(event.target.value)}
              placeholder="Describe what you need help with..."
              aria-label="Message the safety team"
              maxLength={5000}
              rows={4}
            />
            <button
              className="btn btn-primary w-full"
              style={{ marginTop: 12 }}
              onClick={sendMessageWithLocation}
              disabled={!supportDraft.trim() || sendingSupport}
            >
              <MdMessage /> Send Message with Location
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
