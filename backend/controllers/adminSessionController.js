const { Op } = require('sequelize')
const { User, UserSession } = require('../models')

exports.getUserSessions = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.userId, { attributes: ['id'] })
    if (!user) return res.status(404).json({ success: false, message: 'User not found' })

    const sessions = await UserSession.findAll({
      where: {
        user_id: user.id,
        revoked_at: null,
        expires_at: { [Op.gt]: new Date() },
      },
      attributes: ['id', 'ip_address', 'user_agent', 'last_seen_at', 'expires_at', 'createdAt'],
      order: [['last_seen_at', 'DESC']],
    })

    res.json({ success: true, count: sessions.length, data: sessions })
  } catch (err) {
    next(err)
  }
}

exports.revokeUserSession = async (req, res, next) => {
  try {
    const [revokedCount] = await UserSession.update(
      { revoked_at: new Date() },
      {
        where: {
          id: req.params.sessionId,
          user_id: req.params.userId,
          revoked_at: null,
          expires_at: { [Op.gt]: new Date() },
        },
      }
    )

    if (!revokedCount) {
      return res.status(404).json({ success: false, message: 'Active session not found' })
    }

    res.json({ success: true, message: 'Session revoked successfully' })
  } catch (err) {
    next(err)
  }
}

exports.revokeUserSessions = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.userId, { attributes: ['id'] })
    if (!user) return res.status(404).json({ success: false, message: 'User not found' })

    const [revokedCount] = await UserSession.update(
      { revoked_at: new Date() },
      {
        where: {
          user_id: user.id,
          revoked_at: null,
          expires_at: { [Op.gt]: new Date() },
        },
      }
    )

    res.json({
      success: true,
      message: `${revokedCount} active session${revokedCount === 1 ? '' : 's'} ended`,
      count: revokedCount,
    })
  } catch (err) {
    next(err)
  }
}
