const router = require('express').Router()
const { body } = require('express-validator')
const { protect } = require('../middleware/auth')
const validate = require('../middleware/validate')
const { getMyMessages, sendMessage } = require('../controllers/supportController')

router.use(protect)

router.get('/messages', getMyMessages)
router.post(
  '/messages',
  [body('message').trim().isLength({ min: 1, max: 5000 }).withMessage('Message must be 1 to 5000 characters')],
  validate,
  sendMessage
)

module.exports = router