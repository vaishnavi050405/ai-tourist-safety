const crypto = require('crypto')
const { Op } = require('sequelize')
const { User, UserSession, sequelize } = require('../models')
const { createUserSession } = require('../services/userSessionService')

// POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { name, password, phone, nationality } = req.body
    const email = req.body.email.trim().toLowerCase()

    const exists = await User.findOne({ where: { email } })
    if (exists) {
      return res.status(409).json({ success: false, message: 'Email already registered' })
    }

    const user = await User.create({
      name,
      email,
      password,
      phone,
      nationality,
      email_verified: true,
    })

    const token = await createUserSession(user.id, req)

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        nationality: user.nationality,
        role: user.role,
      },
    })
  } catch (err) { next(err) }
}

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const rawIdentifier = (req.body.email || req.body.phone || req.body.identifier || '').trim()
    const password = req.body.password || ''

    if (!rawIdentifier || !password) {
      return res.status(400).json({ success: false, message: 'Email / Mobile number and password are required' })
    }

    const cleanPhone = rawIdentifier.replace(/[\s\-()]/g, '')

    const phoneConditions = [
      { phone: rawIdentifier },
      { phone: cleanPhone },
    ]
    if (cleanPhone.startsWith('+91')) {
      phoneConditions.push({ phone: cleanPhone.slice(3) })
    } else if (/^\d{10}$/.test(cleanPhone)) {
      phoneConditions.push({ phone: `+91${cleanPhone}` })
      phoneConditions.push({ phone: `+91 ${cleanPhone}` })
    }

    const user = await User.findOne({
      where: {
        [Op.or]: [
          { email: rawIdentifier.toLowerCase() },
          { email: rawIdentifier },
          ...phoneConditions,
        ],
      },
      attributes: { include: ['password'] },   // password is excluded by default
    })

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email/mobile number or password' })
    }

    await user.update({ last_seen: new Date() })
    const token = await createUserSession(user.id, req)

    res.json({
      success: true,
      token,
      user: {
        id:    user.id,
        name:  user.name,
        email: user.email,
        phone: user.phone,
        role:  user.role,
      },
    })
  } catch (err) { next(err) }
}

// POST /api/auth/forgot-password
exports.forgotPassword = async (req, res, next) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase()
    const { newPassword } = req.body

    const user = await User.findOne({ where: { email } })

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account found with that email address.',
      })
    }

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters.',
      })
    }

    await sequelize.transaction(async (transaction) => {
      await user.update({
        password: newPassword,
        reset_token: null,
        reset_token_expires: null,
      }, { transaction })

      await UserSession.update(
        { revoked_at: new Date() },
        {
          where: { user_id: user.id, revoked_at: null },
          transaction,
        }
      )
    })

    res.json({ success: true, message: 'Password has been reset successfully. You can now sign in.' })
  } catch (err) { next(err) }
}
