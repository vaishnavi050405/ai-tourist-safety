const router = require('express').Router()
const { body } = require('express-validator')
const {
  register,
  login,
  forgotPassword,
} = require('../controllers/authController')
const { logout } = require('../controllers/sessionController')
const { protect } = require('../middleware/auth')
const validate = require('../middleware/validate')

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').trim().isEmail().withMessage('Valid email required'),
    body('phone').trim().notEmpty().withMessage('Mobile number is required')
      .matches(/^\+?[0-9][0-9\s-]{6,19}$/).withMessage('Valid mobile number required'),
    body('nationality').trim().notEmpty().withMessage('Nationality is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validate,
  register
)

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  login
)

router.post('/logout', protect, logout)

router.post(
  '/forgot-password',
  [
    body('email').trim().isEmail().withMessage('Valid email required'),
    body('newPassword').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validate,
  forgotPassword
)

module.exports = router
