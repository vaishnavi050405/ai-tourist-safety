const router = require('express').Router()
const { body } = require('express-validator')
const { protect } = require('../middleware/auth')
const validate = require('../middleware/validate')
const {
  getSafetyScore,
  getRiskAnalysis,
  getHazardZones,
  getNearbyServices,
  getPlaces,
  getPopularPlacesByCity,
  searchLocation,
  getCrowdStatus,
} = require('../controllers/safetyController')

// Public
router.get('/hazards', getHazardZones)
router.get('/nearby-services', getNearbyServices)
router.get('/places', getPlaces)
router.get('/places/nearby', getPlaces)
router.get('/cities/:city/popular-places', getPopularPlacesByCity)
router.get('/search-location', searchLocation)
router.get('/crowd', getCrowdStatus)

// Protected
router.post(
  '/score',
  protect,
  [
    body('location').notEmpty().withMessage('Location is required'),
    body('lat').notEmpty().withMessage('Latitude is required').isFloat(),
    body('lng').notEmpty().withMessage('Longitude is required').isFloat()
  ],
  validate,
  getSafetyScore
)

router.post(
  '/risk',
  protect,
  [body('destination').notEmpty().withMessage('Destination is required')],
  validate,
  getRiskAnalysis
)

module.exports = router
