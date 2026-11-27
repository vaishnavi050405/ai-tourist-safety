const crypto = require('crypto')
const jwt = require('jsonwebtoken')
const { UserSession } = require('../models')

const createUserSession = async (userId, req) => {
  const sessionId = crypto.randomUUID()
  const token = jwt.sign(
    { id: userId, sid: sessionId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  )
  const decoded = jwt.decode(token)

  if (!decoded || typeof decoded.exp !== 'number') {
    throw new Error('Unable to determine login session expiration')
  }

  await UserSession.create({
    id: sessionId,
    user_id: userId,
    ip_address: req.ip || null,
    user_agent: req.get('user-agent')?.slice(0, 512) || null,
    last_seen_at: new Date(),
    expires_at: new Date(decoded.exp * 1000),
  })

  return token
}

module.exports = { createUserSession }
