const router = require('express').Router()
const { body } = require('express-validator')
const { protect } = require('../middleware/auth')
const validate = require('../middleware/validate')
const { sendChatMessage } = require('../controllers/aiController')

router.post(
  '/chat',
  protect,
  [body('message').notEmpty().withMessage('Message cannot be empty')],
  validate,
  sendChatMessage
)

module.exports = router
