import { useEffect, useState } from 'react'
import { MdNotifications, MdSend } from 'react-icons/md'
import { broadcastAdminAlert, getAdminNotifications, markAdminNotificationsRead, setAdminAlertVisibility } from '../services/api'
import './AdminNotifications.css'
import './AdminAlertVisibility.css'

export default function AdminNotifications() {
  const [items, setItems] = useState([])
  const [form, setForm] = useState({ title: '', description: '', severity: 'warning' })
  const [sending, setSending] = useState(false)
  const [loadError, setLoadError] = useState('')

  const load = async () => {
    try {
      const { data } = await getAdminNotifications()
      if (data?.success) {
        setItems(data.data || [])
        setLoadError('')
      } else {
        setLoadError('Could not load notifications.')
      }
    } catch (error) {
      setLoadError(error.response?.data?.message || 'Could not load notifications. Check your connection and try again.')
    }
  }

  useEffect(() => {
    let active = true
    const refresh = async () => {
      if (active) await load()
    }

    refresh()
    const interval = window.setInterval(refresh, 5000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [])
  const markRead = async () => { await markAdminNotificationsRead(); load() }
  const send = async event => { event.preventDefault(); setSending(true); try { await broadcastAdminAlert(form); setForm({ title: '', description: '', severity: 'warning' }); await load() } finally { setSending(false) } }
  const toggleAlertVisibility = async item => {
    try {
      await setAdminAlertVisibility(item.alertId, !item.visibleToTourists)
      await load()
    } catch (error) {
      window.alert(error.response?.data?.message || 'Could not update alert visibility.')
    }
  }

  return (
    <div className="admin-notifications-page">
      <header>
        <div>
          <span>ADMIN COMMUNICATIONS</span>
          <h1>Notifications & Alerts</h1>
          <p>Review system events and publish safety advisories.</p>
        </div>
        <button onClick={markRead}>Mark all read</button>
      </header>
      <section className="notification-layout">
        <form className="broadcast-form" onSubmit={send}>
          <h2><MdSend /> Send Safety Alert</h2>
          <input required placeholder="Alert title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          <textarea required placeholder="Message for the operations feed" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          <select value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value })}>
            <option value="info">Information</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
          </select>
          <button disabled={sending}>{sending ? 'Sending...' : 'Broadcast Alert'}</button>
        </form>
        <div className="notification-feed">
          <h2><MdNotifications /> Activity Feed</h2>
          {loadError && <div className="notification-empty" role="alert">{loadError}</div>}
          {items.map(item => (
            <article key={item.id}>
              <i className={`feed-dot feed-${item.severity}`} />
              <div>
                <strong>{item.title}</strong>
                <p>{item.description}</p>
                <small>{item.time}</small>
              </div>
              {item.type === 'broadcast' && (
                <button
                  type="button"
                  className="alert-visibility-toggle"
                  onClick={() => toggleAlertVisibility(item)}
                >
                  {item.visibleToTourists ? 'Hide from tourists' : 'Show to tourists'}
                </button>
              )}
            </article>
          ))}
          {!items.length && !loadError && <div className="notification-empty">No notifications available.</div>}
        </div>
      </section>
    </div>
  )
}
