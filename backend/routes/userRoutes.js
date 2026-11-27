const router = require('express').Router()
const { protect } = require('../middleware/auth')
const { getProfile, updateProfile, getStats, getPublishedAlerts } = require('../controllers/userController')

router.use(protect)               // all user routes require auth

router.get('/profile', getProfile)
router.put('/profile', updateProfile)
router.get('/stats', getStats)
router.get('/alerts', getPublishedAlerts)

module.exports = router
