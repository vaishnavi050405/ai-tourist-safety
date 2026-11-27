import { useState, useEffect } from 'react'
import api, { generateTripPlan, regenerateTripPlan, searchLocation } from '../services/api'
import { MdFlightTakeoff, MdAdd, MdArrowForward, MdLocationOn, MdShield, MdExplore } from 'react-icons/md'
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import './TravelPlanner.css'

function LocationSuggestions({ items, onSelect }) {
  return (
    <div className="location-suggestions">
      {items.slice(0, 6).map(item => (
        <button
          key={`${item.place_id}-${item.display_name}`}
          type="button"
          className="location-suggestion"
          onMouseDown={(e) => {
            e.preventDefault()
            onSelect(item)
          }}
        >
          <MdLocationOn />
          <span>{item.display_name}</span>
        </button>
      ))}
    </div>
  )
}

const isValidCoordinate = (value, min, max) => (
  value !== null &&
  value !== undefined &&
  value !== '' &&
  Number.isFinite(Number(value)) &&
  Number(value) >= min &&
  Number(value) <= max
)

const getMappableActivities = itinerary => {
  if (!Array.isArray(itinerary)) return []

  return itinerary.flatMap(day => {
    if (!day || typeof day !== 'object' || !Array.isArray(day.activities)) return []

    return day.activities.filter(activity => (
      activity &&
      isValidCoordinate(activity.latitude, -90, 90) &&
      isValidCoordinate(activity.longitude, -180, 180)
    ))
  })
}

export default function TravelPlanner() {
  const [trips, setTrips] = useState([])
  const [selectedTrip, setSelectedTrip] = useState(null)
  const [selectedDayIndex, setSelectedDayIndex] = useState(0)
  const [activeTab, setActiveTab] = useState('Overview')
  const [form, setForm] = useState({ title: '', from: '', to: '', startDate: '', endDate: '', travelers: 1, budget: '', transportMode: 'Bus', travelTime: 'Morning', travelStyle: 'balanced', interests: '', foodPreferences: '', accommodation: 'mid-range', activityPreferences: '', pace: 'comfortable' })
  const [generating, setGenerating] = useState(false)
  const [plannerError, setPlannerError] = useState('')
  const [locationSuggestions, setLocationSuggestions] = useState({ from: [], to: [] })
  const [activeLocationField, setActiveLocationField] = useState(null)

  useEffect(() => {
    fetchTrips()
  }, [])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('.location-autocomplete')) {
        setActiveLocationField(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const timer = setTimeout(async () => {
      const results = await Promise.all(['from', 'to'].map(async field => {
        if (!form[field] || form[field].trim().length < 2) return [field, []]
        try {
          const response = await searchLocation(form[field].trim())
          return [field, response.data?.data || []]
        } catch {
          return [field, []]
        }
      }))
      setLocationSuggestions(previous => ({ ...previous, ...Object.fromEntries(results) }))
    }, 250)

    return () => clearTimeout(timer)
  }, [form.from, form.to])

  const fetchTrips = async () => {
    try {
      const res = await api.get('/travel/trips')
      if (res.data && res.data.data) {
        // Map backend snake_case to frontend camelCase for display
        const mapped = res.data.data.map(mapTrip)
        setTrips(mapped)
        if (mapped.length > 0) setSelectedTrip(mapped[0])
      }
    } catch (err) {
      console.error('Failed to fetch trips:', err)
    }
  }

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value })

  const handleLocationChange = e => {
    const { name, value } = e.target
    setForm(previous => ({ ...previous, [name]: value }))
    setActiveLocationField(name)
  }

  const selectLocation = (field, suggestion) => {
    setForm(previous => ({ ...previous, [field]: suggestion.display_name }))
    setLocationSuggestions(previous => ({ ...previous, [field]: [] }))
    setActiveLocationField(null)
  }

  const getSuggestedMode = (budget, travelers) => {
    const perPerson = budget / (travelers || 1)
    if (perPerson >= 8000) return 'Aeroplane'
    if (perPerson >= 4000) return 'Ship'
    if (perPerson >= 1500) return 'Car'
    return 'Bus'
  }

  const handleBudgetChange = e => {
    const newBudget = e.target.value
    const suggested = getSuggestedMode(newBudget, form.travelers)
    setForm({ ...form, budget: newBudget, transportMode: suggested })
  }

  const handleTravelerChange = e => {
    const newCount = e.target.value
    const suggested = getSuggestedMode(form.budget, newCount)
    setForm({ ...form, travelers: newCount, transportMode: suggested })
  }

  const handleCreate = async e => {
    e.preventDefault()
    setGenerating(true)
    setPlannerError('')
    try {
      const response = await generateTripPlan({
        title: form.title,
        origin: form.from,
        destination: form.to,
        start_date: form.startDate,
        end_date: form.endDate || form.startDate,
        travelers: Number(form.travelers),
        budget: Number(form.budget),
        currency: 'INR',
        transport_mode: form.transportMode,
        travel_time: form.travelTime,
        travel_style: form.travelStyle,
        interests: form.interests,
        food_preferences: form.foodPreferences,
        accommodation: form.accommodation,
        activity_preferences: form.activityPreferences,
        pace: form.pace,
      })
      const savedTrip = mapTrip(response.data.data)
      setTrips(previous => [savedTrip, ...previous])
      setSelectedTrip(savedTrip)
      setSelectedDayIndex(0)
      setForm({ title: '', from: '', to: '', startDate: '', endDate: '', travelers: 1, budget: '', transportMode: 'Bus', travelTime: 'Morning', travelStyle: 'balanced', interests: '', foodPreferences: '', accommodation: 'mid-range', activityPreferences: '', pace: 'comfortable' })
    } catch (err) {
      const data = err.response?.data
      // express-validator returns { errors: [{field, message}] }
      const msg = data?.errors?.map(e => e.message).join(', ')
        || data?.message
        || 'Could not generate this trip. Check the destination and dates, then try again.'
      setPlannerError(msg)
    } finally {
      setGenerating(false)
    }
  }

  const mapTrip = trip => ({
    ...trip,
    from: trip.origin,
    to: trip.destination,
    transportMode: trip.transport_mode,
    bestRoute: trip.best_route,
    ticketInfo: trip.ticket_info,
    travelTime: trip.travel_time,
    suggestedPlaces: trip.suggested_places,
    safetyScore: trip.safety_score ?? 70,
    date: trip.start_date,
    logistics: trip.logistics,
  })

  const regenerate = async (instruction) => {
    if (!selectedTrip) return
    setGenerating(true)
    setPlannerError('')
    try {
      const response = await regenerateTripPlan(selectedTrip.id, { interests: instruction })
      const updated = mapTrip(response.data.data)
      setTrips(previous => previous.map(trip => trip.id === updated.id ? updated : trip))
      setSelectedTrip(updated)
    } catch (err) {
      setPlannerError(err.response?.data?.message || 'Could not regenerate this itinerary.')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="planner-page animate-fadeIn">
      <div className="planner-heading">
        <div>
          <p className="planner-eyebrow">AI-powered travel studio</p>
          <h1 className="section-title">Plan your next adventure</h1>
          <p className="section-subtitle">Build a thoughtful itinerary around your time, pace, and budget.</p>
        </div>
        <div className="planner-heading-actions">
          <span className="planner-live-dot" /> Live planning engine
          <button className="btn btn-primary btn-sm" onClick={() => document.querySelector('.planner-create-panel input')?.focus()}><MdAdd /> New trip</button>
        </div>
      </div>

      <div className="planner-dashboard">
        <aside className="planner-create-panel">
          <div className="planner-panel-heading">
            <div><span className="planner-panel-kicker">Start here</span><h2>Create your trip</h2></div>
            <MdFlightTakeoff />
          </div>
          <p className="planner-panel-copy">Tell us what a great trip looks like and we will map the details around you.</p>
          <form onSubmit={handleCreate} className="planner-form">
            <div className="planner-form-section-title">Where are you going?</div>
            <div className="form-group">
              <label className="form-label">Trip title</label>
              <input name="title" value={form.title} onChange={handleChange} className="form-input" placeholder="e.g. Bali escape" required />
            </div>
            <div className="form-group">
              <label className="form-label">From</label>
              <div className="location-autocomplete">
                <input name="from" value={form.from} onChange={handleLocationChange} onFocus={() => setActiveLocationField('from')} className="form-input" placeholder="Origin city" autoComplete="off" required />
                {activeLocationField === 'from' && locationSuggestions.from.length > 0 && <LocationSuggestions items={locationSuggestions.from} onSelect={item => selectLocation('from', item)} />}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Destination</label>
              <div className="location-autocomplete">
                <input name="to" value={form.to} onChange={handleLocationChange} onFocus={() => setActiveLocationField('to')} className="form-input" placeholder="City or country" autoComplete="off" required />
                {activeLocationField === 'to' && locationSuggestions.to.length > 0 && <LocationSuggestions items={locationSuggestions.to} onSelect={item => selectLocation('to', item)} />}
              </div>
            </div>

            <div className="planner-form-section-title">When and how?</div>
            <div className="planner-form-two-col">
              <div className="form-group"><label className="form-label">Start date</label><input name="startDate" type="date" value={form.startDate} onChange={handleChange} className="form-input" required /></div>
              <div className="form-group"><label className="form-label">End date</label><input name="endDate" type="date" value={form.endDate} min={form.startDate} onChange={handleChange} className="form-input" required /></div>
            </div>
            <div className="planner-form-two-col">
              <div className="form-group"><label className="form-label">Travelers</label><input name="travelers" type="number" min="1" max="20" value={form.travelers} onChange={handleTravelerChange} className="form-input" required /></div>
              <div className="form-group"><label className="form-label">Budget (₹)</label><input name="budget" type="number" value={form.budget} onChange={handleBudgetChange} className="form-input" placeholder="50,000" required /></div>
            </div>
            <div className="planner-form-two-col">
              <div className="form-group"><label className="form-label">Travel style</label><select name="travelStyle" value={form.travelStyle} onChange={handleChange} className="form-input"><option value="budget">Budget</option><option value="balanced">Balanced</option><option value="luxury">Luxury</option></select></div>
              <div className="form-group"><label className="form-label">Pace</label><select name="pace" value={form.pace} onChange={handleChange} className="form-input"><option value="relaxed">Relaxed</option><option value="comfortable">Comfortable</option><option value="fast">Packed</option></select></div>
            </div>
            <details className="planner-more-options">
              <summary>More preferences</summary>
              <div className="planner-more-grid">
                <div className="form-group"><label className="form-label">Transport</label><select name="transportMode" value={form.transportMode} onChange={handleChange} className="form-input"><option value="Bus">Bus</option><option value="Car">Car</option><option value="Ship">Ship</option><option value="Aeroplane">Aeroplane</option></select></div>
                <div className="form-group"><label className="form-label">Accommodation</label><select name="accommodation" value={form.accommodation} onChange={handleChange} className="form-input"><option value="budget">Budget</option><option value="mid-range">Mid-range</option><option value="luxury">Luxury</option></select></div>
                <div className="form-group"><label className="form-label">Interests</label><input name="interests" value={form.interests} onChange={handleChange} className="form-input" placeholder="Culture, nature" /></div>
                <div className="form-group"><label className="form-label">Food</label><input name="foodPreferences" value={form.foodPreferences} onChange={handleChange} className="form-input" placeholder="Local cuisine" /></div>
                <div className="form-group"><label className="form-label">Activities</label><input name="activityPreferences" value={form.activityPreferences} onChange={handleChange} className="form-input" placeholder="Walking, hiking" /></div>
              </div>
            </details>
            {plannerError && <div className="planner-error" role="alert">{plannerError}</div>}
            <button type="submit" className="btn btn-primary planner-generate-button" disabled={generating}>{generating ? <><span className="spinner" /> Generating plan...</> : <><MdFlightTakeoff /> Generate my trip</>}</button>
          </form>
        </aside>

        <main className="planner-workspace">
          {selectedTrip ? <>
            <div className="planner-destination-hero">
              <div className="planner-destination-icon"><MdLocationOn /></div>
              <div><p className="planner-eyebrow">Your next escape</p><h2>{selectedTrip.to}</h2><p>{selectedTrip.date} · {selectedTrip.travelers} travelers · {selectedTrip.status || 'Planned'}</p></div>
              <div className="planner-hero-score"><MdShield /><strong>{selectedTrip.safetyScore}</strong><span>Safety score</span></div>
            </div>
            <div className="planner-tabs">
              {['Overview', 'Itinerary', 'Map', 'Budget', 'Weather'].map(tab => (
                <button
                  key={tab}
                  className={`planner-tab ${activeTab === tab ? 'planner-tab-active' : ''}`}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>
            <section className="planner-itinerary-panel">
              <div className="planner-section-heading"><div><span className="planner-panel-kicker">Your schedule</span><h2>Day-by-day itinerary</h2></div><div className="planner-refine-actions"><button className="btn btn-secondary btn-sm" disabled={generating} onClick={() => regenerate('more relaxing')}>Relax it</button><button className="btn btn-secondary btn-sm" disabled={generating} onClick={() => regenerate('cheaper options')}>Make cheaper</button></div></div>
              <div className="planner-day-tabs">
                {(selectedTrip.itinerary || []).map((day, index) => (
                  <span
                    key={index}
                    style={{ cursor: 'pointer' }}
                    className={`planner-day-tab ${selectedDayIndex === index ? 'planner-day-tab-active' : ''}`}
                    onClick={() => setSelectedDayIndex(index)}
                  >
                    Day {index + 1}
                    <small>{typeof day === 'string' ? selectedTrip.date : day.date}</small>
                  </span>
                ))}
              </div>
              <div className="planner-itinerary-content">
                <div className="planner-timeline">
                  {(() => {
                    const currentDay = selectedTrip.itinerary?.[selectedDayIndex] || selectedTrip.itinerary?.[0]
                    const activities = currentDay?.activities || []
                    if (!activities.length) {
                      return <p className="planner-empty">No detailed activities scheduled for this day.</p>
                    }
                    return (
                      <>
                        {currentDay.stay && (
                          <div className="planner-timeline-item" style={{ borderLeftColor: '#756bf7' }}>
                            <span className="planner-timeline-time">Hotel</span>
                            <span className="planner-timeline-dot" style={{ background: '#756bf7' }} />
                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <strong>{currentDay.stay.type}</strong>
                                <span style={{ color: '#2ed573', fontWeight: 700, fontSize: '0.75rem' }}>
                                  ₹{currentDay.stay.estimatedNightlyCost} / night
                                </span>
                              </div>
                              <p>Nightly accommodation stay allocation for {selectedTrip.travelers} traveler(s)</p>
                            </div>
                          </div>
                        )}

                        {activities.map((activity, index) => (
                          <div className="planner-timeline-item" key={`${activity.placeId || activity.title}-${index}`}>
                            <span className="planner-timeline-time">{activity.time}</span>
                            <span className="planner-timeline-dot" />
                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <strong>{activity.title}</strong>
                                <span style={{ color: activity.estimatedCost > 0 ? '#675bf4' : '#2ed573', fontWeight: 700, fontSize: '0.75rem' }}>
                                  {activity.estimatedCost > 0 ? `₹${activity.estimatedCost}` : 'Free Entry'}
                                </span>
                              </div>
                              <p>{activity.description}</p>
                              <small>{activity.durationMinutes} min · {activity.category}</small>
                            </div>
                          </div>
                        ))}

                        {currentDay.meals && currentDay.meals.length > 0 && (
                          <div className="planner-timeline-item" style={{ borderLeftColor: '#ffa502' }}>
                            <span className="planner-timeline-time">Dining</span>
                            <span className="planner-timeline-dot" style={{ background: '#ffa502' }} />
                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <strong>Meals & Food Allocation</strong>
                                <span style={{ color: '#ffa502', fontWeight: 700, fontSize: '0.75rem' }}>
                                  ₹{currentDay.breakdown?.food ?? currentDay.meals.reduce((s, m) => s + (m.cost || 0), 0)} / day
                                </span>
                              </div>
                              <p>Breakfast, Lunch & Dinner estimated budget for authentic local cuisine.</p>
                            </div>
                          </div>
                        )}
                      </>
                    )
                  })()}
                </div>
                <div className="planner-feature-place">
                  {(() => {
                    const currentDay = selectedTrip.itinerary?.[selectedDayIndex] || selectedTrip.itinerary?.[0]
                    const featActivity = currentDay?.activities?.[0]
                    return featActivity ? (
                      <>
                        <div className="planner-place-art"><MdExplore /></div>
                        <span className="planner-place-category">Featured stop</span>
                        <h3>{featActivity.title}</h3>
                        <p>{featActivity.location}</p>
                        <span className="badge badge-success">
                          {featActivity.estimatedCost > 0 ? `Cost: ₹${featActivity.estimatedCost}` : 'Free Attraction'}
                        </span>
                        {currentDay.dailyCost > 0 && (
                          <div style={{ marginTop: '14px', paddingTop: '10px', borderTop: '1px solid #e4eaf3' }}>
                            <div style={{ fontSize: '0.7rem', color: '#8894a8' }}>Day {selectedDayIndex + 1} Total Cost</div>
                            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#263552' }}>₹{currentDay.dailyCost}</div>
                          </div>
                        )}
                      </>
                    ) : null
                  })()}
                </div>
              </div>
            </section>
          </> : <div className="planner-empty-state"><MdFlightTakeoff /><h2>Your trip workspace is ready</h2><p>Fill in the form to create your first itinerary.</p></div>}
        </main>
      </div>

      {selectedTrip && <div className="planner-lower-grid">
        <section className="planner-widget planner-map-widget">
          <div className="planner-widget-heading">
            <h3><MdExplore /> Itinerary map</h3>
            <span>{selectedTrip.to}</span>
          </div>
          {(() => {
            const activities = getMappableActivities(selectedTrip.itinerary)
            const center = activities.length
              ? [Number(activities[0].latitude), Number(activities[0].longitude)]
              : [20.5937, 78.9629]
            const route = activities.map(activity => [
              Number(activity.latitude),
              Number(activity.longitude),
            ])

            return (
              <MapContainer center={center} zoom={11} className="planner-map">
                <TileLayer
                  attribution="&copy; OpenStreetMap contributors"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {activities.map((activity, index) => (
                  <Marker
                    key={`${activity.placeId || activity.title}-${index}`}
                    position={[Number(activity.latitude), Number(activity.longitude)]}
                  >
                    <Popup>
                      <strong>{activity.title}</strong>
                      <br />
                      {activity.location}
                    </Popup>
                  </Marker>
                ))}
                {route.length > 1 && <Polyline positions={route} color="#635bff" />}
              </MapContainer>
            )
          })()}
        </section>
        <section className="planner-widget planner-budget-widget">
          <div className="planner-widget-heading"><h3>Budget planner</h3><span>{selectedTrip.currency || 'INR'}</span></div>
          <div className="planner-budget-total">₹{selectedTrip.budget_breakdown?.total ?? selectedTrip.budget ?? 0}<small>Exact Total Budget</small></div>
          <div className="planner-budget-bar"><span style={{ width: '100%' }} /></div>

          {selectedTrip.budget_breakdown?.categories ? (
            <>
              <div className="planner-budget-row"><span>🏨 Stay & Lodging</span><strong>₹{selectedTrip.budget_breakdown.categories.accommodation || 0}</strong></div>
              <div className="planner-budget-row"><span>🍽️ Food & Dining</span><strong>₹{selectedTrip.budget_breakdown.categories.food || 0}</strong></div>
              <div className="planner-budget-row"><span>🎟️ Attractions & Tickets</span><strong>₹{selectedTrip.budget_breakdown.categories.attractions || 0}</strong></div>
              <div className="planner-budget-row"><span>🚕 Local Transit</span><strong>₹{selectedTrip.budget_breakdown.categories.transportation || 0}</strong></div>
              <div className="planner-budget-row"><span>🛡️ Buffer & Misc</span><strong>₹{selectedTrip.budget_breakdown.categories.miscellaneous || 0}</strong></div>
            </>
          ) : (
            <div className="planner-budget-row"><span>Remaining</span><strong>₹{selectedTrip.budget_breakdown?.remaining ?? 0}</strong></div>
          )}

          <div className="planner-budget-row" style={{ borderTop: '2px solid #e2e8f4', marginTop: '10px', paddingTop: '8px' }}>
            <span>Per traveler</span>
            <strong>₹{Math.round((selectedTrip.budget_breakdown?.total || selectedTrip.budget || 0) / (selectedTrip.travelers || 1))}</strong>
          </div>
        </section>
        <section className="planner-widget planner-weather-widget">
          <div className="planner-widget-heading"><h3>Weather forecast</h3><span>Day {selectedDayIndex + 1}</span></div>
          {(() => {
            const currentDay = selectedTrip.itinerary?.[selectedDayIndex] || selectedTrip.itinerary?.[0]
            const weather = currentDay?.weather
            return weather ? (
              <>
                <div className="planner-weather-main">
                  <span>☀️</span>
                  <strong>{weather.temperatureMax}°</strong>
                  <div>
                    <b>Forecast</b>
                    <small>Rain {weather.rainProbability ?? 'n/a'}% · Wind {weather.windSpeed ?? 'n/a'} km/h</small>
                  </div>
                </div>
                <div className="planner-weather-note">{currentDay.summary || 'Plan outdoor stops around the forecast. Conditions are provider data.'}</div>
              </>
            ) : (
              <p className="planner-empty">Forecast unavailable for these dates.</p>
            )
          })()}
        </section>
        <section className="planner-widget planner-trips-widget"><div className="planner-widget-heading"><h3>Saved trips</h3><span>{trips.length} total</span></div>{trips.slice(0, 3).map(trip => <button className={`planner-saved-trip ${trip.id === selectedTrip.id ? 'planner-saved-trip-active' : ''}`} key={trip.id} onClick={() => { setSelectedTrip(trip); setSelectedDayIndex(0); }}><span><MdLocationOn /><b>{trip.to}</b><small>{trip.date} · {trip.travelers} travelers</small></span><MdArrowForward /></button>)}</section>
      </div>}
    </div>
  )
}
