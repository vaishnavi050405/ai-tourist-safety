import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import './AdminLiveMap.css'

const riskColors = {
  low: '#2ed573',
  moderate: '#ffc107',
  high: '#ff6b81',
  critical: '#ff4757',
}

export default function AdminLiveMap({ zones, emergencies, users = [], responseTeams = [] }) {
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const layerRef = useRef(null)
  const [mapReady, setMapReady] = useState(false)
  const [filters, setFilters] = useState({ sos: true, zones: true, tourists: true, teams: true })
  const [searchParams] = useSearchParams()
  const selectedEmergencyId = searchParams.get('emergencyId')

  useEffect(() => {
    let mounted = true

    const initMap = async () => {
      const L = await import('leaflet')
      if (!mounted || !mapRef.current || mapInstanceRef.current) return

      const map = L.map(mapRef.current, { zoomControl: false }).setView([20.5937, 78.9629], 4.7)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
      }).addTo(map)
      L.control.zoom({ position: 'topright' }).addTo(map)
      layerRef.current = L.layerGroup().addTo(map)
      mapInstanceRef.current = map
      setMapReady(true)
    }

    initMap()
    return () => {
      mounted = false
      mapInstanceRef.current?.remove()
      mapInstanceRef.current = null
    }
  }, [])

  useEffect(() => {
    let mounted = true
    const renderMarkers = async () => {
      const L = await import('leaflet')
      if (!mounted || !layerRef.current) return
      layerRef.current.clearLayers()

      if (filters.zones) zones.filter(zone => zone.is_active !== false).forEach(zone => {
        const lat = Number(zone.latitude)
        const lng = Number(zone.longitude)
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return
        const color = riskColors[zone.risk_level] || riskColors.moderate
        L.circleMarker([lat, lng], {
          radius: 7,
          color,
          fillColor: color,
          fillOpacity: 0.86,
          weight: 2,
        }).bindPopup(`<strong>${zone.name}</strong><br>${zone.risk_level} risk · score ${zone.risk_score}`).addTo(layerRef.current)
      })

      if (filters.sos) emergencies.filter(em => (
        em.status !== 'resolved' && em.status !== 'cancelled'
      ) || String(em.id) === selectedEmergencyId).forEach(emergency => {
        const lat = Number(emergency.latitude)
        const lng = Number(emergency.longitude)
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return
        const marker = L.marker([lat, lng], {
          icon: L.divIcon({
            className: 'admin-map-emergency-marker',
            html: '<span>!</span>',
            iconSize: [28, 28],
            iconAnchor: [14, 14],
          }),
        }).bindPopup(`<strong>SOS ALERT #${emergency.id}</strong><br>Tourist: ${emergency.user?.name || 'Tourist'}<br>Type: ${emergency.type}<br>Location: ${emergency.address || 'GPS location'}<br>Coordinates: ${lat.toFixed(5)}, ${lng.toFixed(5)}<br>Status: ${emergency.status}`)
          .addTo(layerRef.current)

        if (String(emergency.id) === selectedEmergencyId) {
          mapInstanceRef.current?.setView([lat, lng], 15)
          marker.openPopup()
        }
      })

      if (filters.tourists) users.filter(user => user.latitude && user.longitude).forEach(user => {
        L.circleMarker([Number(user.latitude), Number(user.longitude)], { radius: 5, color: '#58a6ff', fillColor: '#58a6ff', fillOpacity: 0.9 })
          .bindPopup(`<strong>Tourist</strong><br>${user.name || 'Tourist'}`).addTo(layerRef.current)
      })

      if (filters.teams) responseTeams.filter(team => team.latitude && team.longitude).forEach(team => {
        L.circleMarker([Number(team.latitude), Number(team.longitude)], { radius: 6, color: '#c084fc', fillColor: '#c084fc', fillOpacity: 0.9 })
          .bindPopup(`<strong>Response Team</strong><br>${team.name}<br>${team.status}`).addTo(layerRef.current)
      })
    }

    renderMarkers()
    return () => { mounted = false }
  }, [zones, emergencies, users, responseTeams, filters, selectedEmergencyId, mapReady])

  return <div className="admin-live-map-shell"><div className="admin-map-filters">{Object.entries(filters).map(([key, enabled]) => <button key={key} className={enabled ? 'active' : ''} onClick={() => setFilters(current => ({ ...current, [key]: !current[key] }))}>{key === 'sos' ? 'SOS' : key === 'zones' ? 'Risk Zones' : key === 'teams' ? 'Response Teams' : 'Tourists'}</button>)}</div><div className="admin-live-map" ref={mapRef} aria-label="Live safety map" /></div>
}
