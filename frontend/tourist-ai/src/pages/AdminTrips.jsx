import { useCallback, useEffect, useMemo, useState } from 'react'
import { MdFlightTakeoff, MdRefresh, MdSearch } from 'react-icons/md'
import { getAdminTrips } from '../services/api'
import './AdminTrips.css'

const TRIP_STATUSES = ['all', 'planned', 'ongoing', 'completed', 'cancelled']

const formatDate = value => {
  if (!value) return 'Date unavailable'
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

const formatBudget = trip => {
  if (trip.budget === null || trip.budget === undefined || trip.budget === '') return 'Not provided'
  const amount = Number(trip.budget)
  if (!Number.isFinite(amount)) return `${trip.budget} ${trip.currency || ''}`.trim()

  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: trip.currency || 'INR',
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `${trip.currency || 'INR'} ${amount.toLocaleString()}`
  }
}

const formatList = value => {
  if (Array.isArray(value)) {
    return value.map(item => (
      typeof item === 'string' ? item : item?.name || item?.title || item?.label
    )).filter(Boolean).join(', ')
  }
  return typeof value === 'string' ? value : ''
}

const formatActivity = activity => {
  if (typeof activity === 'string') return activity
  if (!activity || typeof activity !== 'object') return ''
  return [activity.time, activity.title || activity.name, activity.location]
    .filter(Boolean)
    .join(' · ')
}

function TripDetails({ trip }) {
  const itinerary = Array.isArray(trip.itinerary) ? trip.itinerary : []
  const places = formatList(trip.suggested_places)
  const recommendations = formatList(trip.ai_recommendations)
  const alerts = formatList(trip.alerts)

  return (
    <details className="admin-trip-details">
      <summary>View trip details</summary>
      <div className="admin-trip-detail-grid">
        <section>
          <h3>Tourist</h3>
          <p>{trip.user?.name || 'Unknown tourist'}</p>
          <p>{trip.user?.email || 'Email unavailable'}</p>
          <p>{trip.user?.phone || 'Phone unavailable'}</p>
          {trip.user?.nationality && <p>Nationality: {trip.user.nationality}</p>}
        </section>
        <section>
          <h3>Travel details</h3>
          <p>Route: {trip.origin || 'Not specified'} → {trip.destination || 'Destination unavailable'}</p>
          <p>Transport: {trip.transport_mode || 'Not specified'} · {trip.travel_time || 'Time not specified'}</p>
          <p>Budget: {formatBudget(trip)} · {trip.travelers || 1} traveler(s)</p>
          <p>Travel style: {trip.travel_style || 'Not specified'} · Pace: {trip.pace || 'Not specified'}</p>
          <p>Accommodation: {trip.accommodation || 'Not specified'}</p>
          {trip.best_route && <p>Route notes: {trip.best_route}</p>}
          {trip.ticket_info && <p>Ticket information: {trip.ticket_info}</p>}
        </section>
        <section>
          <h3>Preferences</h3>
          <p>Interests: {trip.interests || 'None specified'}</p>
          <p>Food: {trip.food_preferences || 'None specified'}</p>
          <p>Activities: {trip.activity_preferences || 'None specified'}</p>
          {places && <p>Suggested places: {places}</p>}
          {recommendations && <p>Safety recommendations: {recommendations}</p>}
          {alerts && <p className="admin-trip-alerts">Planner alerts: {alerts}</p>}
        </section>
        <section className="admin-trip-itinerary">
          <h3>Itinerary</h3>
          {itinerary.length ? itinerary.map((day, index) => {
            const activities = Array.isArray(day?.activities) ? day.activities : []
            return (
              <div className="admin-trip-day" key={day?.date || day?.day || index}>
                <strong>
                  {day?.title || day?.dayLabel || `Day ${day?.day || index + 1}`}
                  {day?.date ? ` · ${formatDate(day.date)}` : ''}
                </strong>
                {day?.summary && <p>{day.summary}</p>}
                {activities.length > 0 && (
                  <ul>
                    {activities.map((activity, activityIndex) => (
                      <li key={`${activity?.title || activity?.name || activityIndex}-${activityIndex}`}>
                        {formatActivity(activity)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )
          }) : <p>No itinerary details available.</p>}
        </section>
      </div>
    </details>
  )
}

export default function AdminTrips() {
  const [trips, setTrips] = useState([])
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadTrips = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await getAdminTrips()
      if (!data?.success || !Array.isArray(data.data)) {
        throw new Error(data?.message || 'The trip list could not be loaded.')
      }
      setTrips(data.data)
    } catch (loadError) {
      setError(loadError.response?.data?.message || loadError.message || 'Could not load trips. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadTrips()
  }, [loadTrips])

  const filteredTrips = useMemo(() => {
    const query = search.trim().toLowerCase()
    return trips.filter(trip => {
      if (status !== 'all' && trip.status !== status) return false
      if (!query) return true
      return [
        trip.title,
        trip.destination,
        trip.origin,
        trip.status,
        trip.user?.name,
        trip.user?.email,
        trip.user?.phone,
      ].some(value => String(value || '').toLowerCase().includes(query))
    })
  }, [trips, status, search])

  const statusCounts = useMemo(() => trips.reduce((counts, trip) => {
    counts[trip.status] = (counts[trip.status] || 0) + 1
    return counts
  }, {}), [trips])

  return (
    <div className="admin-trips-page">
      <header className="admin-trips-header">
        <div className="admin-trips-heading-icon"><MdFlightTakeoff /></div>
        <div>
          <span className="admin-trips-eyebrow">TOURIST TRAVEL PLANS</span>
          <h1>Trip Planner</h1>
          <p>Review every tourist’s planned trip, itinerary, and travel details.</p>
        </div>
        <button type="button" className="admin-trips-refresh" onClick={loadTrips} disabled={loading}>
          <MdRefresh className={loading ? 'admin-trips-spinning' : ''} />
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </header>

      <section className="admin-trips-toolbar" aria-label="Trip filters">
        <div className="admin-trips-filters">
          {TRIP_STATUSES.map(item => (
            <button
              type="button"
              key={item}
              className={status === item ? 'admin-trip-filter admin-trip-filter-active' : 'admin-trip-filter'}
              onClick={() => setStatus(item)}
              aria-pressed={status === item}
            >
              {item === 'all' ? 'All trips' : item}
              <span>{item === 'all' ? trips.length : statusCounts[item] || 0}</span>
            </button>
          ))}
        </div>
        <label className="admin-trips-search">
          <MdSearch />
          <input
            type="search"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search tourist, destination, or trip"
          />
        </label>
      </section>

      {error && (
        <div className="admin-trips-message admin-trips-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={loadTrips}>Try again</button>
        </div>
      )}
      {!error && loading && <div className="admin-trips-message">Loading tourist trips…</div>}
      {!error && !loading && filteredTrips.length === 0 && (
        <div className="admin-trips-message">
          {trips.length ? 'No trips match the current filters.' : 'No tourist trips have been planned yet.'}
        </div>
      )}

      {!error && !loading && filteredTrips.length > 0 && (
        <section className="admin-trips-list" aria-label="Tourist planned trips">
          <p className="admin-trips-result-count">Showing {filteredTrips.length} of {trips.length} trips</p>
          {filteredTrips.map(trip => (
            <article className="admin-trip-card" key={trip.id}>
              <div className="admin-trip-main">
                <div className="admin-trip-title-row">
                  <div>
                    <h2>{trip.title || `${trip.origin || 'Trip'} to ${trip.destination || 'destination'}`}</h2>
                    <p className="admin-trip-route">{trip.origin || 'Origin not specified'} <span>→</span> {trip.destination || 'Destination unavailable'}</p>
                  </div>
                  <span className={`admin-trip-status admin-trip-status-${trip.status || 'unknown'}`}>
                    {(trip.status || 'unknown').replace('_', ' ')}
                  </span>
                </div>
                <div className="admin-trip-summary">
                  <div><span>Tourist</span><strong>{trip.user?.name || 'Unknown tourist'}</strong><small>{trip.user?.email || 'Email unavailable'}</small></div>
                  <div><span>Travel dates</span><strong>{formatDate(trip.start_date)} – {formatDate(trip.end_date)}</strong></div>
                  <div><span>Travelers</span><strong>{trip.travelers || 1}</strong></div>
                  <div><span>Budget</span><strong>{formatBudget(trip)}</strong></div>
                </div>
              </div>
              <TripDetails trip={trip} />
            </article>
          ))}
        </section>
      )}
    </div>
  )
}
