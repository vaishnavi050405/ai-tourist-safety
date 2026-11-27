const { User, Trip, Emergency, AdminAlert } = require('../models')

// GET /api/user/profile
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
    })
    res.json({ success: true, data: user })
  } catch (err) { next(err) }
}

// PUT /api/user/profile
exports.updateProfile = async (req, res, next) => {
  try {
    const allowed = ['name', 'phone', 'nationality', 'avatar', 'emergency_contacts', 'saved_destinations', 'preferences']
    const updates = {}
    allowed.forEach((field) => { if (req.body[field] !== undefined) updates[field] = req.body[field] })

    await User.update(updates, { where: { id: req.user.id } })
    const updated = await User.findByPk(req.user.id, { attributes: { exclude: ['password'] } })

    res.json({ success: true, data: updated })
  } catch (err) { next(err) }
}

// GET /api/user/stats
exports.getStats = async (req, res, next) => {
  try {
    const tripCount = await Trip.count({ where: { user_id: req.user.id } })
    const sosCount = await Emergency.count({ where: { user_id: req.user.id } })
    res.json({ success: true, data: { trips: tripCount, sos: sosCount } })
  } catch (err) { next(err) }
}

// GET /api/user/alerts
exports.getPublishedAlerts = async (req, res, next) => {
  try {
    const alerts = await AdminAlert.findAll({
      where: { visible_to_tourists: true },
      attributes: ['id', 'title', 'description', 'severity', 'target_zone', 'createdAt'],
      order: [['created_at', 'DESC']],
    })
    res.json({ success: true, count: alerts.length, data: alerts })
  } catch (err) { next(err) }
}
