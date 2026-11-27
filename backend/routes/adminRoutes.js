const router = require('express').Router()
const { protect, adminOnly } = require('../middleware/auth')
const { param } = require('express-validator')
const {
  getAdminStats,
  getAllEmergencies,
  updateEmergencyStatus,
  getAllZones,
  createSafetyZone,
  updateSafetyZone,
  deleteSafetyZone,
  getAllUsers,
  updateUserRole,
  removeTourist,
  getAllTrips,
  getResponseTeams,
  updateResponseTeam,
  getNotifications,
  broadcastAlert,
  setAlertVisibility,
  markNotificationsRead,
  getReportsData,
} = require('../controllers/adminController')
const {
  getUserSessions,
  revokeUserSession,
  revokeUserSessions,
} = require('../controllers/adminSessionController')
const validate = require('../middleware/validate')

// All admin endpoints require valid JWT authentication and role === 'admin'
router.use(protect, adminOnly)

// Dashboard Stats
router.get('/stats', getAdminStats)

// Emergency Dispatch Center
router.get('/emergencies', getAllEmergencies)
router.patch('/emergencies/:id', updateEmergencyStatus)

// Safety Zones Management
router.get('/zones', getAllZones)
router.post('/zones', createSafetyZone)
router.put('/zones/:id', updateSafetyZone)
router.delete('/zones/:id', deleteSafetyZone)

// Users & Tourists Registry
router.get('/users', getAllUsers)
router.patch('/users/:id/role', updateUserRole)
router.delete('/users/:id', removeTourist)
router.get(
  '/users/:userId/sessions',
  [param('userId').isInt({ min: 1 }).withMessage('Valid user ID required')],
  validate,
  getUserSessions
)
router.delete(
  '/users/:userId/sessions/:sessionId',
  [
    param('userId').isInt({ min: 1 }).withMessage('Valid user ID required'),
    param('sessionId').isUUID().withMessage('Valid session ID required'),
  ],
  validate,
  revokeUserSession
)
router.delete(
  '/users/:userId/sessions',
  [param('userId').isInt({ min: 1 }).withMessage('Valid user ID required')],
  validate,
  revokeUserSessions
)

// Trip Safety Monitoring
router.get('/trips', getAllTrips)

// Response Teams Operations
router.get('/response-teams', getResponseTeams)
router.patch('/response-teams/:id', updateResponseTeam)

// Notifications & Safety Advisories
router.get('/notifications', getNotifications)
router.post('/notifications/broadcast', broadcastAlert)
router.patch('/notifications/:id/visibility', setAlertVisibility)
router.patch('/notifications/read', markNotificationsRead)

// Reports & Operations Analytics
router.get('/reports', getReportsData)

module.exports = router
