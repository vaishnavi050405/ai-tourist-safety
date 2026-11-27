const router = require('express').Router()
const { body, param } = require('express-validator')
const { protect, adminOnly } = require('../middleware/auth')
const validate = require('../middleware/validate')
const {
  getConversations,
  getConversationMessages,
  markConversationRead,
  replyToConversation,
  updateConversationSession,
} = require('../controllers/supportController')

router.use(protect, adminOnly)

router.get('/conversations', getConversations)
router.patch(
  '/conversations/:userId/read',
  [param('userId').isInt({ min: 1 }).withMessage('Valid tourist ID required')],
  validate,
  markConversationRead
)
router.patch(
  '/conversations/:userId/session',
  [
    param('userId').isInt({ min: 1 }).withMessage('Valid tourist ID required'),
    body('status').isIn(['open', 'closed']).withMessage('Session status must be open or closed'),
  ],
  validate,
  updateConversationSession
)
router.get('/conversations/:userId/messages', getConversationMessages)
router.post(
  '/conversations/:userId/messages',
  [
    param('userId').isInt({ min: 1 }).withMessage('Valid tourist ID required'),
    body('message').trim().isLength({ min: 1, max: 5000 }).withMessage('Message must be 1 to 5000 characters'),
  ],
  validate,
  replyToConversation
)

module.exports = router