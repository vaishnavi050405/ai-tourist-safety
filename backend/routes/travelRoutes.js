const router = require('express').Router()
const { body } = require('express-validator')
const { protect } = require('../middleware/auth')
const validate = require('../middleware/validate')
const {
  createTripPlan,
  getMyTrips,
  getTripById,
  updateTrip,
  deleteTrip,
  generateAndSaveTrip,
  regenerateTrip,
} = require('../controllers/travelController')

router.use(protect)

router.route('/trips')
  .get(getMyTrips)
  .post(
    [
      body('title').notEmpty().withMessage('Trip title is required'),
      body('destination').notEmpty().withMessage('Destination is required'),
      body('start_date').isDate().withMessage('Valid start date required (YYYY-MM-DD)'),
      body('end_date').isDate().withMessage('Valid end date required (YYYY-MM-DD)'),
    ],
    validate,
    createTripPlan
  )

router.route('/trips/:id')
  .get(getTripById)
  .put(updateTrip)
  .delete(deleteTrip)

router.post('/trips/:id/regenerate', regenerateTrip)

router.post('/generate', [
  body('destination')
    .isString().trim()
    .isLength({ min: 2, max: 150 })
    .withMessage('Destination is required (2–150 characters)'),
  body('start_date')
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('start_date must be YYYY-MM-DD'),
  body('end_date')
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('end_date must be YYYY-MM-DD'),
  body('travelers')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('Travelers must be between 1 and 20'),
  body('budget')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Budget must be a positive number'),
], validate, generateAndSaveTrip)

// Alias: POST /plan  (matches frontend api.js: POST /travel/plan)
router.post(
  '/plan',
  [
    body('title').notEmpty().withMessage('Trip title is required'),
    body('destination').notEmpty().withMessage('Destination is required'),
    body('start_date').isDate().withMessage('Valid start date required'),
    body('end_date').isDate().withMessage('Valid end date required'),
  ],
  validate,
  createTripPlan
)

module.exports = router
