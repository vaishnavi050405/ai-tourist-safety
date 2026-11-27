const notifications = []
const recentEvents = new Map()
let nextId = 0

const addNotification = ({ dedupeKey, dedupeMs = 0, ...event }) => {
  const now = Date.now()
  if (dedupeKey) {
    const previous = recentEvents.get(dedupeKey)
    if (previous && now - previous.timestamp < dedupeMs) return previous.notification
  }

  const notification = {
    id: `notif-${now}-${++nextId}`,
    time: 'Just now',
    timestamp: new Date(now).toISOString(),
    read: false,
    ...event,
  }
  notifications.unshift(notification)
  if (notifications.length > 200) notifications.length = 200

  if (dedupeKey) recentEvents.set(dedupeKey, { timestamp: now, notification })
  return notification
}

const markAllNotificationsRead = () => {
  notifications.forEach(notification => { notification.read = true })
}

const markSupportNotificationsRead = (userId) => {
  notifications.forEach(notification => {
    if (notification.type === 'chat' && Number(notification.userId) === Number(userId)) {
      notification.read = true
    }
  })
}

module.exports = {
  addNotification,
  getNotifications: () => notifications,
  markAllNotificationsRead,
  markSupportNotificationsRead,
}