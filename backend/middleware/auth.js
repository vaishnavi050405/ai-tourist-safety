const jwt  = require('jsonwebtoken')
const { Op } = require('sequelize')
const { User, UserSession } = require('../models')

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Not authorised — no token' })
    }

    const token = authHeader.split(' ')[1]
    let decoded
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch (err) {
      return res.status(401).json({ success: false, message: 'Token invalid or expired' })
    }

    if (typeof decoded.sid !== 'string') {
      return res.status(401).json({ success: false, message: 'Session expired. Please sign in again.' })
    }

    const session = await UserSession.findOne({
      where: {
        id: decoded.sid,
        user_id: decoded.id,
        revoked_at: null,
        expires_at: { [Op.gt]: new Date() },
      },
    })
    if (!session) {
      return res.status(401).json({ success: false, message: 'Session expired or revoked' })
    }

    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ['password'] },
    })
    if (!user) return res.status(401).json({ success: false, message: 'User no longer exists' })

    if (Date.now() - new Date(session.last_seen_at).getTime() >= 60_000) {
      await session.update({ last_seen_at: new Date() })
    }
    req.user = user
    req.authSession = session
    next()
  } catch (err) {
    next(err)
  }
}

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') return next()
  return res.status(403).json({ success: false, message: 'Admin access only' })
}

module.exports = { protect, adminOnly }
