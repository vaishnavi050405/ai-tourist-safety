import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

const LocationContext = createContext(null)

export function LocationProvider({ children }) {
  const [activeLocation, setActiveLocation] = useState(() => {
    const stored = localStorage.getItem('toursafe_active_location')
    return stored ? JSON.parse(stored) : null
  })
  const [liveLocation, setLiveLocation] = useState(null)
  const [liveLocationStatus, setLiveLocationStatus] = useState('detecting')
  const [liveLocationError, setLiveLocationError] = useState(null)
  const watchIdRef = useRef(null)
  const reverseGeocodeTimerRef = useRef(null)

  useEffect(() => {
    if (activeLocation) {
      localStorage.setItem('toursafe_active_location', JSON.stringify(activeLocation))
    }
  }, [activeLocation])

  const updateLocation = useCallback((lat, lng, name, countryCode = 'IN', source = 'search') => {
    setActiveLocation({ lat, lng, name, countryCode, source })
  }, [])

  const applyLivePosition = useCallback((position) => {
    const { latitude, longitude, accuracy } = position.coords
    const current = {
      lat: latitude,
      lng: longitude,
      accuracy,
      timestamp: position.timestamp,
      source: 'live',
    }

    setLiveLocation(current)
    setLiveLocationStatus('tracking')
    setLiveLocationError(null)

    setActiveLocation(previous => {
      if (previous && previous.source !== 'live') return previous
      return {
        ...current,
        name: previous?.name || 'Getting location name...',
        countryCode: previous?.countryCode || 'IN',
      }
    })

    if (reverseGeocodeTimerRef.current) window.clearTimeout(reverseGeocodeTimerRef.current)
    reverseGeocodeTimerRef.current = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
        )
        const data = await response.json()
        const name = data.city || data.locality || data.principalSubdivision || 'Current Location'
        const countryCode = (data.countryCode || 'IN').toUpperCase()

        setLiveLocation(previous => previous ? {
          ...previous,
          name,
          countryCode,
        } : previous)

        setActiveLocation(previous => {
          if (!previous || previous.source !== 'live') return previous
          return { ...previous, name, countryCode }
        })
      } catch {
        setLiveLocation(previous => previous ? {
          ...previous,
          name: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
          countryCode: 'IN',
        } : previous)
      }
    }, 300)
  }, [])

  const handleLocationError = useCallback((error) => {
    setLiveLocationStatus('error')
    setLiveLocationError(error)
  }, [])

  const refreshLiveLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLiveLocationStatus('error')
      setLiveLocationError({ code: 0, message: 'Geolocation is not supported by this browser.' })
      return
    }

    setLiveLocationStatus('detecting')
    navigator.geolocation.getCurrentPosition(applyLivePosition, handleLocationError, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 10000,
    })
  }, [applyLivePosition, handleLocationError])

  useEffect(() => {
    if (!navigator.geolocation) {
      setLiveLocationStatus('error')
      setLiveLocationError({ code: 0, message: 'Geolocation is not supported by this browser.' })
      return
    }

    watchIdRef.current = navigator.geolocation.watchPosition(applyLivePosition, handleLocationError, {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 10000,
    })

    return () => {
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current)
      if (reverseGeocodeTimerRef.current) window.clearTimeout(reverseGeocodeTimerRef.current)
    }
  }, [applyLivePosition, handleLocationError])

  return (
    <LocationContext.Provider value={{
      activeLocation,
      updateLocation,
      liveLocation,
      liveLocationStatus,
      liveLocationError,
      refreshLiveLocation,
    }}>
      {children}
    </LocationContext.Provider>
  )
}

export const useLocation = () => useContext(LocationContext)
