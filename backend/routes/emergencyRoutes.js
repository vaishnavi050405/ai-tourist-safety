const router = require('express').Router()
const { body } = require('express-validator')
const { protect } = require('../middleware/auth')
const validate = require('../middleware/validate')
const {
  sendSOS,
  getNearbyHelp,
  getMyEmergencies,
} = require('../controllers/emergencyController')

router.use(protect)   // all emergency routes require auth

router.post(
  '/sos',
  [
    body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude required'),
    body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude required'),
  ],
  validate,
  sendSOS
)

router.get('/nearby',  getNearbyHelp)
router.get('/history', getMyEmergencies)

module.exports = router
