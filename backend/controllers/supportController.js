const { Op, fn, col, literal } = require('sequelize')
const { sequelize } = require('../config/db')
const { User, SupportMessage } = require('../models')
const { addNotification, markSupportNotificationsRead } = require('../services/adminNotificationService')

exports.getMyMessages = async (req, res, next) => {
  try {
    const messages = await SupportMessage.findAll({
      where: { user_id: req.user.id },
      include: [{ model: User, as: 'sender', attributes: ['id', 'name', 'role'] }],
      order: [['id', 'DESC']],
      limit: 500,
    })
    res.json({ success: true, data: messages.reverse() })
  } catch (err) {
    next(err)
  }
}

exports.sendMessage = async (req, res, next) => {
  try {
    await User.update(
      { support_status: 'open', support_closed_at: null },
      { where: { id: req.user.id, support_status: 'closed' } }
    )

    const message = await SupportMessage.create({
      user_id: req.user.id,
      sender_id: req.user.id,
      sender_role: 'tourist',
      message: req.body.message.trim(),
    })
    const savedMessage = await SupportMessage.findByPk(message.id, {
      include: [{ model: User, as: 'sender', attributes: ['id', 'name', 'role'] }],
    })
    addNotification({
      type: 'chat',
      title: `New message from ${req.user.name || 'Tourist'}`,
      description: req.body.message.trim(),
      severity: 'info',
      userId: req.user.id,
    })
    res.status(201).json({ success: true, data: savedMessage })
  } catch (err) {
    next(err)
  }
}

exports.getConversations = async (req, res, next) => {
  try {
    const [latestMessages, unreadMessages] = await Promise.all([
      SupportMessage.findAll({
        attributes: ['user_id', [fn('MAX', col('id')), 'latest_message_id']],
        group: ['user_id'],
        order: [[literal('latest_message_id'), 'DESC']],
        limit: 100,
        raw: true,
      }),
      SupportMessage.findAll({
        attributes: ['user_id', [fn('COUNT', col('id')), 'unread_count']],
        where: { sender_role: 'tourist', read_by_admin: false },
        group: ['user_id'],
        raw: true,
      }),
    ])
    const ids = latestMessages.map(item => item.latest_message_id)
    const messages = ids.length
      ? await SupportMessage.findAll({
          where: { id: { [Op.in]: ids } },
          include: [{
            model: User,
            as: 'customer',
            attributes: ['id', 'name', 'email', 'support_status', 'support_closed_at'],
          }],
        })
      : []
    const byId = new Map(messages.map(message => [message.id, message]))
    const unreadByUser = new Map(unreadMessages.map(item => [String(item.user_id), Number(item.unread_count)]))
    res.json({
      success: true,
      data: latestMessages.map(item => {
        const message = byId.get(Number(item.latest_message_id))
        if (!message) return null
        return { ...message.get({ plain: true }), unreadCount: unreadByUser.get(String(item.user_id)) || 0 }
      }).filter(Boolean),
    })
  } catch (err) {
    next(err)
  }
}

exports.markConversationRead = async (req, res, next) => {
  try {
    await SupportMessage.update(
      { read_by_admin: true },
      { where: { user_id: req.params.userId, sender_role: 'tourist', read_by_admin: false } }
    )
    markSupportNotificationsRead(req.params.userId)
    res.json({ success: true })
  } catch (err) {
    next(err)
  }
}

exports.updateConversationSession = async (req, res, next) => {
  try {
    const customer = await User.findOne({
      where: { id: req.params.userId, role: 'tourist' },
      attributes: ['id'],
    })
    if (!customer) return res.status(404).json({ success: false, message: 'Tourist not found' })

    const status = req.body.status
    await customer.update({
      support_status: status,
      support_closed_at: status === 'closed' ? new Date() : null,
    })

    res.json({ success: true, data: { status: customer.support_status, closedAt: customer.support_closed_at } })
  } catch (err) {
    next(err)
  }
}

exports.getConversationMessages = async (req, res, next) => {
  try {
    const messages = await SupportMessage.findAll({
      where: { user_id: req.params.userId },
      include: [{ model: User, as: 'sender', attributes: ['id', 'name', 'role'] }],
      order: [['id', 'DESC']],
      limit: 500,
    })
    res.json({ success: true, data: messages.reverse() })
  } catch (err) {
    next(err)
  }
}

exports.replyToConversation = async (req, res, next) => {
  try {
    const customer = await User.findOne({
      where: { id: req.params.userId, role: 'tourist' },
      attributes: ['id', 'support_status'],
    })
    if (!customer) return res.status(404).json({ success: false, message: 'Tourist not found' })
    if (customer.support_status === 'closed') {
      return res.status(409).json({ success: false, message: 'Reopen this support session before replying.' })
    }

    await SupportMessage.update(
      { read_by_admin: true },
      { where: { user_id: customer.id, sender_role: 'tourist', read_by_admin: false } }
    )
    markSupportNotificationsRead(customer.id)
    const message = await SupportMessage.create({
      user_id: customer.id,
      sender_id: req.user.id,
      sender_role: 'admin',
      read_by_admin: true,
      message: req.body.message.trim(),
    })
    const savedMessage = await SupportMessage.findByPk(message.id, {
      include: [{ model: User, as: 'sender', attributes: ['id', 'name', 'role'] }],
    })
    res.status(201).json({ success: true, data: savedMessage })
  } catch (err) {
    next(err)
  }
}