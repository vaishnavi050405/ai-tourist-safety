const axios = require('axios')
const { Trip } = require('../models')
const { generateTripPlan } = require('../services/tripPlannerService')

const ML_URL = () => process.env.ML_ENGINE_URL || 'http://localhost:8000'

// POST /api/travel/plan
exports.createTripPlan = async (req, res, next) => {
  try {
    const { 
      title, destination, origin, start_date, end_date, 
      travelers, budget, currency, transport_mode, 
      best_route, ticket_info, travel_time, suggested_places, itinerary, logistics 
    } = req.body

    const trip = await Trip.create({
      user_id: req.user.id,
      title: title || `${origin} to ${destination}`,
      destination,
      origin,
      start_date: start_date || new Date(),
      end_date: end_date || new Date(),
      travelers,
      budget,
      currency: currency || 'INR',
      transport_mode,
      best_route,
      ticket_info,
      travel_time,
      suggested_places,
      itinerary,
      logistics,
      status: 'planned'
    })

    res.status(201).json({ success: true, data: trip })
  } catch (err) { next(err) }
}

// POST /api/travel/generate
exports.generateAndSaveTrip = async (req, res, next) => {
  try {
    const destination = (req.body.destination || '').trim()
    if (!destination) {
      return res.status(400).json({ success: false, message: 'Destination is required.' })
    }

    let plan
    try {
      plan = await generateTripPlan(req.body)
    } catch (serviceErr) {
      // Surface a clean message for common failures
      const msg = serviceErr.message || ''
      if (msg.includes('Could not find location') || msg.includes('ENOTFOUND') || msg.includes('geocod')) {
        return res.status(422).json({
          success: false,
          message: `Could not find "${destination}". Please check the spelling and try again.`,
        })
      }
      if (serviceErr.code === 'ECONNABORTED' || msg.toLowerCase().includes('timeout')) {
        return res.status(503).json({
          success: false,
          message: 'Location services timed out. Please try again in a moment.',
        })
      }
      // All other service errors — forward to global handler with real message
      serviceErr.statusCode = 502
      return next(serviceErr)
    }

    const trip = await Trip.create({
      user_id:             req.user.id,
      title:               req.body.title || `${destination} itinerary`,
      destination:         plan.trip.destination,
      origin:              req.body.origin || null,
      start_date:          req.body.start_date,
      end_date:            req.body.end_date,
      travelers:           req.body.travelers,
      budget:              req.body.budget || null,
      currency:            req.body.currency || 'INR',
      transport_mode:      req.body.transport_mode || 'Local transit',
      travel_time:         req.body.travel_time || 'Morning',
      suggested_places:    plan.places,
      itinerary:           plan.days,
      preferences:         req.body,
      budget_breakdown:    plan.budget,
      generation_metadata: { generatedAt: new Date().toISOString(), sources: plan.sources, warnings: plan.warnings },
      alerts:              plan.warnings,
      status:              'planned',
      // Preference fields from the trip planner form
      travel_style:         req.body.travel_style        || 'balanced',
      interests:            req.body.interests            || null,
      food_preferences:     req.body.food_preferences    || null,
      accommodation:        req.body.accommodation       || 'mid-range',
      activity_preferences: req.body.activity_preferences || null,
      pace:                 req.body.pace                || 'comfortable',
    })

    res.status(201).json({ success: true, data: trip, plan })
  } catch (err) {
    next(err)
  }
}

// POST /api/travel/trips/:id/regenerate
exports.regenerateTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findOne({ where: { id: req.params.id, user_id: req.user.id } })
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' })
    const plan = await generateTripPlan({
      ...trip.preferences,
      ...req.body,
      destination: req.body.destination || trip.destination,
      start_date: req.body.start_date || trip.start_date,
      end_date: req.body.end_date || trip.end_date,
      travelers: req.body.travelers || trip.travelers,
      budget: req.body.budget || trip.budget,
    })
    await trip.update({ itinerary: plan.days, suggested_places: plan.places, budget_breakdown: plan.budget, generation_metadata: { generatedAt: new Date().toISOString(), sources: plan.sources, warnings: plan.warnings }, alerts: plan.warnings })
    res.json({ success: true, data: trip, plan })
  } catch (err) {
    next(err)
  }
}

// GET /api/travel/trips
exports.getMyTrips = async (req, res, next) => {
  try {
    const trips = await Trip.findAll({
      where: { user_id: req.user.id },
      order: [['start_date', 'DESC']],
    })
    res.json({ success: true, count: trips.length, data: trips })
  } catch (err) { next(err) }
}

// GET /api/travel/trips/:id
exports.getTripById = async (req, res, next) => {
  try {
    const trip = await Trip.findOne({ where: { id: req.params.id, user_id: req.user.id } })
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' })
    res.json({ success: true, data: trip })
  } catch (err) { next(err) }
}

// PUT /api/travel/trips/:id
exports.updateTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findOne({ where: { id: req.params.id, user_id: req.user.id } })
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' })

    const allowed = [
      'title', 'destination', 'origin', 'start_date', 'end_date',
      'travelers', 'budget', 'currency', 'status',
      'transport_mode', 'travel_time', 'best_route', 'ticket_info',
      'suggested_places', 'itinerary', 'logistics', 'preferences',
      'budget_breakdown', 'generation_metadata', 'alerts',
      'safety_score', 'risk_level', 'ai_recommendations',
      // Preference fields from the trip planner form
      'travel_style', 'interests', 'food_preferences',
      'accommodation', 'activity_preferences', 'pace',
    ]
    const updates = {}
    allowed.forEach((f) => { if (req.body[f] !== undefined) updates[f] = req.body[f] })
    await trip.update(updates)

    res.json({ success: true, data: trip })
  } catch (err) { next(err) }
}

// DELETE /api/travel/trips/:id
exports.deleteTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findOne({ where: { id: req.params.id, user_id: req.user.id } })
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' })
    await trip.destroy()
    res.json({ success: true, message: 'Trip deleted' })
  } catch (err) { next(err) }
}
