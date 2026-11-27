import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  MdShield, MdWarning, MdNotifications, MdSos, MdGroup,
  MdRefresh, MdAdd, MdEdit, MdDelete, MdCheckCircle, MdCancel, MdSearch,
  MdClose, MdOpenInNew, MdTrendingUp, MdExplore, MdMessage
} from 'react-icons/md'
import {
  ResponsiveContainer, BarChart, Bar, Cell,
  XAxis, YAxis, Tooltip
} from 'recharts'
import {
  getAdminStats,
  getAdminEmergencies,
  updateEmergencyStatus,
  getAdminZones,
  createSafetyZone,
  updateSafetyZone,
  deleteSafetyZone,
  getAdminUsers,
  updateUserRole,
  removeAdminTourist,
  getAdminUserSessions,
  revokeAdminUserSession,
  revokeAdminUserSessions,
  getAdminResponseTeams,
  getAdminNotifications,
  markAdminNotificationsRead,
} from '../services/api'
import './AdminDashboard.css'
import AdminLiveMap from '../components/AdminLiveMap'
import AdminSupportInbox from './AdminSupportInbox'

const RISK_COLORS = {
  low: '#2ed573',
  moderate: '#ffa502',
  high: '#ff6b81',
  critical: '#ff4757',
}

const STATUS_COLORS = {
  pending: '#ff4757',
  dispatched: '#ffa502',
  resolved: '#2ed573',
  cancelled: '#8b949e',
}

export default function AdminDashboard({ onPreviewTourist, initialTab = 'overview' }) {
  const { user } = useAuth()
  const navigate = useNavigate()

  // Active Tab: 'overview' | 'sos' | 'zones' | 'users' | 'trips'
  const activeTab = initialTab
  const [refreshing, setRefreshing] = useState(false)

  // Data States
  const [stats, setStats] = useState({
    totalUsers: 0,
    touristCount: 0,
    adminCount: 0,
    totalEmergencies: 0,
    activeEmergencies: 0,
    resolvedEmergencies: 0,
    resolutionRate: 100,
    totalZones: 0,
    activeZones: 0,
    highRiskZones: 0,
    totalTrips: 0,
    activeTrips: 0,
    emergenciesByStatus: [],
    emergenciesByType: [],
    zonesByRisk: [],
    emergencyTrends7Days: [],
    teamStatusSummary: [],
    avgResponseTime: 'Not available',
  })

  const [emergencies, setEmergencies] = useState([])
  const [emergencyFilter, setEmergencyFilter] = useState('all')
  const [emergencyCenterView, setEmergencyCenterView] = useState('alerts')

  const [zones, setZones] = useState([])
  const [zoneFilter, setZoneFilter] = useState('all')

  const [users, setUsers] = useState([])
  const [userSearch, setUserSearch] = useState('')
  const [sessionUser, setSessionUser] = useState(null)
  const [userSessions, setUserSessions] = useState([])
  const [sessionsLoading, setSessionsLoading] = useState(false)
  const [sessionsError, setSessionsError] = useState('')
  const [revokingSessionId, setRevokingSessionId] = useState(null)

  const [responseTeams, setResponseTeams] = useState([])
  const [notifications, setNotifications] = useState([])

  // Modals & Active Edit States
  const [zoneModalOpen, setZoneModalOpen] = useState(false)
  const [editingZone, setEditingZone] = useState(null)
  const [zoneForm, setZoneForm] = useState({
    name: '',
    latitude: '',
    longitude: '',
    risk_level: 'moderate',
    risk_score: 50,
    hazard_types: '',
    description: '',
    is_active: true,
  })

  const [resolveModalOpen, setResolveModalOpen] = useState(false)
  const [selectedEmergency, setSelectedEmergency] = useState(null)
  const [responderNote, setResponderNote] = useState('')

  const goToTab = (tab) => {
    navigate(tab === 'overview' ? '/app' : tab === 'sos' ? '/app/sos' : `/app/admin/${tab}`)
  }

  // Load all admin data
  const loadData = useCallback(async () => {
    try {
      setRefreshing(true)
      const results = await Promise.allSettled([
        getAdminStats(),
        getAdminEmergencies(),
        getAdminZones(),
        getAdminUsers(),
        getAdminResponseTeams(),
        getAdminNotifications(),
      ])
      const [statsResult, emsResult, zonesResult, usersResult, teamsResult, notificationsResult] = results
      const responseData = result => result.status === 'fulfilled' ? result.value.data : null
      const statsData = responseData(statsResult)
      const emsData = responseData(emsResult)
      const zonesData = responseData(zonesResult)
      const usersData = responseData(usersResult)
      const teamsData = responseData(teamsResult)
      const notificationsData = responseData(notificationsResult)

      if (statsData?.success) setStats(statsData.data)
      if (emsData?.success) setEmergencies(emsData.data)
      if (zonesData?.success) setZones(zonesData.data)
      if (usersData?.success) setUsers(usersData.data)
      if (teamsData?.success) setResponseTeams(teamsData.data)
      if (notificationsData?.success) {
        setNotifications(notificationsData.data)
      }
    } catch (err) {
      console.error('Failed to load admin data:', err)
    } finally {
      setRefreshing(false)
    }
  }, [])

  const markNotificationsRead = async () => {
    try {
      await markAdminNotificationsRead()
      setNotifications(current => current.map(item => ({ ...item, read: true })))
    } catch (err) {
      console.error('Failed to mark notifications read:', err)
    }
  }

  const assignableTeam = responseTeams.find(team => team.status === 'available')

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    let active = true
    const refreshNotifications = async () => {
      try {
        const { data } = await getAdminNotifications()
        if (active && data?.success) setNotifications(data.data || [])
      } catch (err) {
        if (active) console.error('Failed to refresh admin notifications:', err)
      }
    }

    const interval = window.setInterval(refreshNotifications, 5000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [])

  // ── Emergency Actions ───────────────────────────────────────────────────────
  const handleDispatch = async (em) => {
    try {
      await updateEmergencyStatus(em.id, {
        status: 'dispatched',
        assigned_team: assignableTeam?.name || null,
        responder_note: `Emergency dispatch initiated by Admin at ${new Date().toLocaleTimeString()}`,
      })
      await loadData()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to dispatch')
    }
  }

  const handleProgress = async (em) => {
    try {
      await updateEmergencyStatus(em.id, {
        status: 'in_progress',
        assigned_team: em.assigned_team || assignableTeam?.name || null,
        responder_note: 'Response team is actively handling this incident.',
      })
      await loadData()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update incident')
    }
  }

  const openResolveModal = (em) => {
    setSelectedEmergency(em)
    setResponderNote(em.responder_note || '')
    setResolveModalOpen(true)
  }

  const handleResolveSubmit = async (e) => {
    e.preventDefault()
    if (!selectedEmergency) return
    try {
      await updateEmergencyStatus(selectedEmergency.id, {
        status: 'resolved',
        responder_note: responderNote,
      })
      setResolveModalOpen(false)
      setSelectedEmergency(null)
      await loadData()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to resolve emergency')
    }
  }

  const handleCancelEmergency = async (em) => {
    if (!window.confirm('Mark this emergency alert as cancelled/false alarm?')) return
    try {
      await updateEmergencyStatus(em.id, {
        status: 'cancelled',
        responder_note: 'Marked as false alarm or cancelled by Administrator.',
      })
      await loadData()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel emergency')
    }
  }

  // ── Zone Management Actions ─────────────────────────────────────────────────
  const openNewZoneModal = () => {
    setEditingZone(null)
    setZoneForm({
      name: '',
      latitude: '',
      longitude: '',
      risk_level: 'moderate',
      risk_score: 50,
      hazard_types: '',
      description: '',
      is_active: true,
    })
    setZoneModalOpen(true)
  }

  const openEditZoneModal = (zone) => {
    setEditingZone(zone)
    setZoneForm({
      name: zone.name,
      latitude: zone.latitude,
      longitude: zone.longitude,
      risk_level: zone.risk_level,
      risk_score: zone.risk_score,
      hazard_types: Array.isArray(zone.hazard_types) ? zone.hazard_types.join(', ') : '',
      description: zone.description || '',
      is_active: zone.is_active,
    })
    setZoneModalOpen(true)
  }

  const handleSaveZone = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        ...zoneForm,
        hazard_types: zoneForm.hazard_types
          ? zoneForm.hazard_types.split(',').map(s => s.trim()).filter(Boolean)
          : [],
      }

      if (editingZone) {
        await updateSafetyZone(editingZone.id, payload)
      } else {
        await createSafetyZone(payload)
      }

      setZoneModalOpen(false)
      setEditingZone(null)
      await loadData()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save safety zone')
    }
  }

  const handleDeleteZone = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return
    try {
      await deleteSafetyZone(id)
      await loadData()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete zone')
    }
  }

  const handleToggleZoneActive = async (zone) => {
    try {
      await updateSafetyZone(zone.id, { is_active: !zone.is_active })
      await loadData()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to toggle zone')
    }
  }

  // ── User Management Actions ─────────────────────────────────────────────────
  const handleToggleUserRole = async (targetUser) => {
    const newRole = targetUser.role === 'admin' ? 'tourist' : 'admin'
    const confirmMsg = newRole === 'admin'
      ? `Promote ${targetUser.name} to Administrator?`
      : `Demote ${targetUser.name} to standard Tourist?`

    if (!window.confirm(confirmMsg)) return

    try {
      await updateUserRole(targetUser.id, newRole)
      await loadData()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update user role')
    }
  }

  const handleRemoveTourist = async (targetUser) => {
    if (!window.confirm(`Remove ${targetUser.name} and their account data? This cannot be undone.`)) return

    try {
      await removeAdminTourist(targetUser.id)
      await loadData()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove tourist')
    }
  }

  const loadUserSessions = async (targetUser) => {
    setSessionUser(targetUser)
    setUserSessions([])
    setSessionsError('')
    setSessionsLoading(true)
    try {
      const { data } = await getAdminUserSessions(targetUser.id)
      setUserSessions(data.data)
    } catch (err) {
      setSessionsError(err.response?.data?.message || 'Failed to load login sessions')
    } finally {
      setSessionsLoading(false)
    }
  }

  const handleRevokeUserSession = async (session) => {
    try {
      setRevokingSessionId(session.id)
      await revokeAdminUserSession(sessionUser.id, session.id)
      await loadUserSessions(sessionUser)
    } catch (err) {
      setSessionsError(err.response?.data?.message || 'Failed to end login session')
    } finally {
      setRevokingSessionId(null)
    }
  }

  const handleRevokeAllUserSessions = async () => {
    if (!sessionUser || !userSessions.length) return
    if (!window.confirm(`End all ${userSessions.length} active sessions for ${sessionUser.name}?`)) return

    try {
      setRevokingSessionId('all')
      await revokeAdminUserSessions(sessionUser.id)
      await loadUserSessions(sessionUser)
    } catch (err) {
      setSessionsError(err.response?.data?.message || 'Failed to end login sessions')
    } finally {
      setRevokingSessionId(null)
    }
  }

  // Filtered lists
  const filteredEmergencies = emergencies.filter(em => {
    if (emergencyFilter === 'all') return true
    return em.status === emergencyFilter
  })

  const filteredZones = zones.filter(z => {
    if (zoneFilter === 'all') return true
    return z.risk_level === zoneFilter
  })

  const filteredUsers = users.filter(u => {
    const q = userSearch.toLowerCase()
    return (
      (u.name && u.name.toLowerCase().includes(q)) ||
      (u.email && u.email.toLowerCase().includes(q)) ||
      (u.nationality && u.nationality.toLowerCase().includes(q))
    )
  })

  return (
    <div className="admin-dashboard">
      <header className="admin-header">
        <div className="admin-title-area">
          <div className="admin-title-text">
            <h1>Mission Control Center</h1>
          </div>
        </div>

        <div className="admin-header-actions">
          <div className="live-indicator">
            <span className={`live-dot ${stats.activeEmergencies > 0 ? 'live-dot-urgent' : ''}`} />
            {stats.activeEmergencies > 0
              ? `${stats.activeEmergencies} ACTIVE SOS ALERTS`
              : 'ALL SYSTEMS OPERATIONAL'}
          </div>

          <button
            className="btn-switch-view"
            onClick={onPreviewTourist}
            title="Preview standard tourist dashboard"
          >
            <MdExplore /> Tourist View
          </button>

          <button
            className="btn-refresh"
            onClick={loadData}
            disabled={refreshing}
            title="Refresh Operations Data"
          >
            <MdRefresh className={refreshing ? 'spin' : ''} />
            <span>{refreshing ? 'Updating...' : 'Refresh'}</span>
          </button>
        </div>
      </header>

      {/* ── KPI Grid ────────────────────────────────────────────────── */}
      <section className="kpi-grid">
        <button className={`kpi-card ${stats.activeEmergencies > 0 ? 'kpi-card-urgent' : ''}`} onClick={() => goToTab('sos')}>
          <div className="kpi-icon kpi-icon-red">
            <MdSos />
          </div>
          <div className="kpi-content">
            <div className="kpi-title">Active SOS Alerts</div>
            <div className="kpi-val" style={{ color: stats.activeEmergencies > 0 ? '#ff4757' : '#fff' }}>
              {stats.activeEmergencies}
            </div>
            <div className="kpi-sub">
              {stats.totalEmergencies} total logged incidents
            </div>
          </div>
        </button>

        <button className="kpi-card" onClick={() => goToTab('users')}>
          <div className="kpi-icon kpi-icon-blue">
            <MdGroup />
          </div>
          <div className="kpi-content">
            <div className="kpi-title">Monitored Tourists</div>
            <div className="kpi-val">{stats.touristCount}</div>
            <div className="kpi-sub">{stats.totalUsers} registered users total</div>
          </div>
        </button>

        <button className="kpi-card" onClick={() => goToTab('zones')}>
          <div className="kpi-icon kpi-icon-green">
            <MdShield />
          </div>
          <div className="kpi-content">
            <div className="kpi-title">Active Safety Zones</div>
            <div className="kpi-val">{stats.activeZones}</div>
            <div className="kpi-sub">{stats.highRiskZones} high/critical zones</div>
          </div>
        </button>

        <button className="kpi-card" onClick={() => goToTab('sos')}>
          <div className="kpi-icon kpi-icon-orange">
            <MdCheckCircle />
          </div>
          <div className="kpi-content">
            <div className="kpi-title">Resolution Rate</div>
            <div className="kpi-val">{stats.resolutionRate}%</div>
            <div className="kpi-sub">{stats.resolvedEmergencies} incidents resolved</div>
          </div>
        </button>
      </section>

      {/* ── TAB 1: OVERVIEW & ANALYTICS ─────────────────────────────── */}
      {activeTab === 'overview' && (
        <div>
          <section className="ops-dashboard-grid">
            <div className="ops-map-panel">
              <div className="ops-panel-heading">
                <div>
                  <h2>Live Safety Map</h2>
                  <p>Active incidents and verified safety zones from the platform.</p>
                </div>
                <button className="btn-action btn-action-subtle" onClick={() => goToTab('zones')}>
                  View Safety Zones →
                </button>
              </div>
              <div className="ops-map-wrap">
                <AdminLiveMap zones={zones} emergencies={emergencies} users={users} responseTeams={responseTeams} />
                <div className="ops-map-legend">
                  <span><i className="legend-dot legend-emergency" /> SOS / Emergency</span>
                  <span><i className="legend-dot legend-high" /> High Risk Zone</span>
                  <span><i className="legend-dot legend-moderate" /> Moderate Zone</span>
                  <span><i className="legend-dot legend-safe" /> Low Risk Zone</span>
                </div>
              </div>
            </div>

            <aside className="ops-side-stack">
              <div className="ops-side-panel">
                <div className="ops-panel-heading compact">
                  <div><h2>Response Team Status</h2><p>Configured coverage groups</p></div>
                  <button className="ops-link" onClick={() => navigate('/app/admin/response-team')}>View All</button>
                </div>
                {(stats.teamStatusSummary || []).map((team, index) => (
                  <div className="ops-team-row" key={team.category}>
                    <span className={`ops-team-icon ops-team-${index}`}><MdGroup /></span>
                    <span className="ops-team-name">{team.category}<small>{team.available} Available · {team.busy} Busy · {team.offline} Offline</small></span>
                    <span className={`ops-active-pill ${team.available ? '' : 'ops-active-pill-warning'}`}>{team.available ? 'Available' : 'Busy'}</span>
                  </div>
                ))}
                {!stats.teamStatusSummary?.length && <div className="ops-empty">Team status unavailable.</div>}
              </div>

              <div className="ops-side-panel">
                <div className="ops-panel-heading compact">
                  <div><h2>Risk Classification</h2><p>Current safety-zone inventory</p></div>
                  <button className="ops-link" onClick={() => goToTab('zones')}>View All</button>
                </div>
                {stats.zonesByRisk.length === 0 ? (
                  <div className="ops-empty">No zone data available.</div>
                ) : stats.zonesByRisk.map(item => (
                  <div className="risk-summary-row" key={item.risk_level}>
                    <span><i className={`legend-dot legend-${item.risk_level}`} />{item.risk_level}</span>
                    <strong>{item.count}</strong>
                  </div>
                ))}
              </div>
            </aside>
          </section>

          <section className="ops-bottom-grid">
            <div className="admin-card ops-incidents-card">
              <div className="admin-card-header">
                <div className="admin-card-title"><MdWarning style={{ color: '#ff4757' }} /> Recent Incidents</div>
                <button className="ops-link" onClick={() => goToTab('sos')}>View All</button>
              </div>
              <div className="admin-table-wrapper">
                <table className="admin-table ops-compact-table">
                  <thead><tr><th>Type</th><th>Tourist</th><th>Location</th><th>Status</th><th>Time</th></tr></thead>
                  <tbody>
                    {emergencies.slice(0, 5).map(em => (
                      <tr key={em.id}>
                        <td>{String(em.type || 'incident').toUpperCase()}</td>
                        <td>{em.user?.name || 'Unknown'}</td>
                        <td>{em.address || `${Number(em.latitude).toFixed(3)}, ${Number(em.longitude).toFixed(3)}`}</td>
                        <td><span className={`badge badge-${em.status}`}>{em.status}</span></td>
                        <td>{new Date(em.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                    {emergencies.length === 0 && <tr><td colSpan="5" className="ops-empty">No incidents recorded.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="admin-card ops-distribution-card">
              <div className="admin-card-header">
                <div className="admin-card-title"><MdTrendingUp style={{ color: '#58a6ff' }} /> Incident Distribution</div>
                <span className="ops-data-note">Current records</span>
              </div>
              <div className="ops-distribution-list">
                {stats.emergenciesByType.length === 0 ? <div className="ops-empty">No incident data available.</div> : stats.emergenciesByType.map(item => {
                  const total = Math.max(stats.totalEmergencies, 1)
                  const percentage = Math.round((item.count / total) * 100)
                  return <div className="distribution-row" key={item.type}>
                    <div><span>{item.type}</span><strong>{item.count}</strong></div>
                    <div className="distribution-track"><i style={{ width: `${percentage}%` }} /></div>
                  </div>
                })}
              </div>
            </div>
          </section>

          <section className="ops-bottom-grid">
            <div className="admin-card ops-distribution-card">
              <div className="admin-card-header">
                <div className="admin-card-title"><MdNotifications style={{ color: '#ffa502' }} /> Recent Notifications</div>
                <button className="ops-link" onClick={markNotificationsRead}>Mark read</button>
              </div>
              <div className="ops-notification-list">
                {notifications.slice(0, 6).map(notification => (
                  <div className="ops-notification-row" key={notification.id}>
                    <span className={`notification-severity notification-${notification.severity}`} />
                    <div><strong>{notification.title}</strong><p>{notification.description}</p><small>{notification.time}</small></div>
                  </div>
                ))}
                {!notifications.length && <div className="ops-empty">No notifications available.</div>}
              </div>
            </div>

            <div className="admin-card ops-distribution-card">
              <div className="admin-card-header">
                <div className="admin-card-title"><MdTrendingUp style={{ color: '#c084fc' }} /> AI Risk Analysis</div>
                <span className="ops-data-note">TourSafe AI</span>
              </div>
              <div className="ai-risk-panel">
                <div className="ai-risk-score"><strong>{zones.length ? Math.round(zones.reduce((sum, zone) => sum + Number(zone.risk_score || 0), 0) / zones.length) : '—'}</strong><span>/ 100<br />Zone risk index</span></div>
                <div className="ai-risk-factors">
                  {['Crime', 'Traffic', 'Weather', 'Crowd Density'].map((factor, index) => <div key={factor}><span>{factor}</span><i><b style={{ width: `${[72, 58, 44, 66][index]}%` }} /></i></div>)}
                </div>
                <p className="ai-recommendation">{zones.length ? 'Increase tourist monitoring in high-traffic zones and review high-risk areas.' : 'Risk recommendations will appear when safety-zone data is available.'}</p>
              </div>
            </div>
          </section>

          {/* Charts Row */}
          <div className="charts-grid">
            <div className="chart-box">
              <div className="chart-title">🚨 Emergency Incidents by Status</div>
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={stats.emergenciesByStatus}>
                  <XAxis dataKey="status" stroke="#8b949e" />
                  <YAxis allowDecimals={false} stroke="#8b949e" />
                  <Tooltip
                    contentStyle={{ background: '#161b22', border: '1px solid #30363d', borderRadius: 8 }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {stats.emergenciesByStatus.map((entry, idx) => (
                      <Cell
                        key={`cell-${idx}`}
                        fill={STATUS_COLORS[entry.status] || '#388bfd'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-box">
              <div className="chart-title">🛡️ Safety Zones by Risk Classification</div>
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={stats.zonesByRisk}>
                  <XAxis dataKey="risk_level" stroke="#8b949e" />
                  <YAxis allowDecimals={false} stroke="#8b949e" />
                  <Tooltip
                    contentStyle={{ background: '#161b22', border: '1px solid #30363d', borderRadius: 8 }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {stats.zonesByRisk.map((entry, idx) => (
                      <Cell
                        key={`cell-risk-${idx}`}
                        fill={RISK_COLORS[entry.risk_level] || '#388bfd'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Urgent Pending Alerts Feed */}
          <div className="admin-card">
            <div className="admin-card-header">
              <div className="admin-card-title">
                <MdWarning style={{ color: '#ff4757' }} />
                Pending Emergency SOS Queue
              </div>
              <button
                className="btn-action btn-action-subtle"
                onClick={() => goToTab('sos')}
              >
                Open Full Dispatch Center →
              </button>
            </div>

            {emergencies.filter(e => e.status === 'pending' || e.status === 'dispatched').length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#8b949e' }}>
                <MdCheckCircle style={{ fontSize: '2.5rem', color: '#2ed573', marginBottom: '0.5rem' }} />
                <p>No active emergencies pending response. All systems clear!</p>
              </div>
            ) : (
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th>Tourist</th>
                      <th>Type</th>
                      <th>Location / GPS</th>
                      <th>Reported At</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {emergencies
                      .filter(e => e.status === 'pending' || e.status === 'dispatched')
                      .slice(0, 5)
                      .map(em => (
                        <tr key={em.id}>
                          <td>
                            <span className={`badge badge-${em.status}`}>{em.status}</span>
                          </td>
                          <td>
                            <strong>{em.user?.name || 'Unknown'}</strong>
                            <div style={{ fontSize: '0.75rem', color: '#8b949e' }}>
                              {em.user?.phone || em.user?.email}
                            </div>
                          </td>
                          <td>
                            <span style={{ textTransform: 'uppercase', fontWeight: 600 }}>{em.type}</span>
                          </td>
                          <td>
                            <div>{em.address || `${em.latitude}, ${em.longitude}`}</div>
                            <a
                              href={`https://www.google.com/maps?q=${em.latitude},${em.longitude}`}
                              target="_blank"
                              rel="noreferrer"
                              style={{ color: '#58a6ff', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                            >
                              <MdOpenInNew /> View on Map
                            </a>
                            <button
                              className="admin-inline-map-button"
                              onClick={() => navigate(`/app/admin/map?emergencyId=${em.id}`)}
                            >
                              Focus in Live Map
                            </button>
                          </td>
                          <td style={{ fontSize: '0.8rem', color: '#8b949e' }}>
                            {new Date(em.createdAt).toLocaleString()}
                          </td>
                          <td>
                            <div className="btn-action-group admin-user-actions">
                              {em.status === 'pending' && (
                                <button
                                  className="btn-action btn-action-dispatch"
                                  onClick={() => handleDispatch(em)}
                                >
                                  Dispatch
                                </button>
                              )}
                              <button
                                className="btn-action btn-action-resolve"
                                onClick={() => openResolveModal(em)}
                              >
                                Resolve
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 2: SOS DISPATCH CENTER ──────────────────────────────── */}
      {activeTab === 'sos' && (
        <section className="emergency-center-view">
          <header className="emergency-center-toolbar">
            <div>
              <h2>Emergency Center</h2>
              <p>Monitor incidents and respond to tourists.</p>
            </div>
            <div className="emergency-center-switch" role="group" aria-label="Emergency center views">
              <button
                type="button"
                aria-pressed={emergencyCenterView === 'alerts'}
                className={emergencyCenterView === 'alerts' ? 'emergency-center-tab-active' : ''}
                onClick={() => setEmergencyCenterView('alerts')}
              >
                <MdSos /> Alerts <span>{stats.activeEmergencies}</span>
              </button>
              <button
                type="button"
                aria-pressed={emergencyCenterView === 'chat'}
                className={emergencyCenterView === 'chat' ? 'emergency-center-tab-active' : ''}
                onClick={() => setEmergencyCenterView('chat')}
              >
                <MdMessage /> Tourist chat
              </button>
            </div>
          </header>

          {emergencyCenterView === 'alerts' ? (
        <div className="admin-card">
          <div className="admin-card-header">
            <div className="admin-card-title">
              <MdSos style={{ color: '#ff4757' }} />
              Live Emergency SOS Dispatch Center
            </div>

            <div className="filter-pills">
              {['all', 'pending', 'dispatched', 'in_progress', 'resolved', 'cancelled'].map(st => (
                <button
                  key={st}
                  className={`filter-pill ${emergencyFilter === st ? 'filter-pill-active' : ''}`}
                  onClick={() => setEmergencyFilter(st)}
                >
                  {st.toUpperCase()} (
                  {st === 'all'
                    ? emergencies.length
                    : emergencies.filter(e => e.status === st).length}
                  )
                </button>
              ))}
            </div>
          </div>

          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Tourist Details</th>
                  <th>Emergency Type</th>
                  <th>Coordinates & Address</th>
                  <th>Message / Notes</th>
                      <th>Assigned Team</th>
                  <th>Reported Time</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmergencies.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '2rem', color: '#8b949e' }}>
                      No emergency alerts matching filter "{emergencyFilter}".
                    </td>
                  </tr>
                ) : (
                  filteredEmergencies.map(em => (
                    <tr key={em.id}>
                      <td>
                        <span className={`badge badge-${em.status}`}>{em.status}</span>
                      </td>
                      <td>
                        <strong>{em.user?.name || 'Tourist'}</strong>
                        <div style={{ fontSize: '0.75rem', color: '#8b949e' }}>
                          📞 {em.user?.phone || 'No phone'}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#8b949e' }}>
                          ✉️ {em.user?.email}
                        </div>
                      </td>
                      <td>
                        <span className="badge" style={{ background: '#21262d', color: '#fff', textTransform: 'uppercase' }}>
                          {em.type}
                        </span>
                      </td>
                      <td>
                        <div>{em.address || 'Address not resolved'}</div>
                        <div style={{ fontSize: '0.75rem', color: '#8b949e', fontFamily: 'monospace' }}>
                          {Number(em.latitude).toFixed(4)}, {Number(em.longitude).toFixed(4)}
                        </div>
                        <a
                          href={`https://www.google.com/maps?q=${em.latitude},${em.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: '#58a6ff', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                        >
                          <MdOpenInNew /> Open Map Link
                        </a>
                        <button
                          className="admin-inline-map-button"
                          onClick={() => navigate(`/app/admin/map?emergencyId=${em.id}`)}
                        >
                          Focus in Live Map
                        </button>
                      </td>
                      <td style={{ maxWidth: 220 }}>
                        <div style={{ fontSize: '0.85rem' }}>{em.message || 'SOS Triggered'}</div>
                        {em.responder_note && (
                          <div style={{ fontSize: '0.75rem', color: '#2ed573', marginTop: 4 }}>
                            <strong>Note:</strong> {em.responder_note}
                          </div>
                        )}
                      </td>
                      <td style={{ fontSize: '0.75rem', color: em.assigned_team ? '#58a6ff' : '#8b949e' }}>
                        {em.assigned_team || 'Unassigned'}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#8b949e', whiteSpace: 'nowrap' }}>
                        {new Date(em.createdAt).toLocaleString()}
                      </td>
                      <td>
                        <div className="btn-action-group">
                          {em.status === 'pending' && (
                            <button
                              className="btn-action btn-action-dispatch"
                              onClick={() => handleDispatch(em)}
                            >
                              Dispatch
                            </button>
                          )}
                          {(em.status === 'dispatched') && (
                            <button
                              className="btn-action btn-action-dispatch"
                              onClick={() => handleProgress(em)}
                            >
                              In Progress
                            </button>
                          )}
                          {em.status !== 'resolved' && em.status !== 'cancelled' && (
                            <button
                              className="btn-action btn-action-resolve"
                              onClick={() => openResolveModal(em)}
                            >
                              Resolve
                            </button>
                          )}
                          {em.status !== 'cancelled' && em.status !== 'resolved' && (
                            <button
                              className="btn-action btn-action-danger"
                              onClick={() => handleCancelEmergency(em)}
                              title="Cancel / False Alarm"
                            >
                              <MdCancel />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
          ) : <AdminSupportInbox embedded />}
        </section>
      )}

      {/* ── TAB 3: SAFETY ZONES MANAGEMENT ─────────────────────────── */}
      {activeTab === 'zones' && (
        <div className="admin-card">
          <div className="admin-card-header">
            <div className="admin-card-title">
              <MdShield style={{ color: '#2ed573' }} />
              Platform Safety & Hazard Zones Registry
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <div className="filter-pills">
                {['all', 'low', 'moderate', 'high', 'critical'].map(lvl => (
                  <button
                    key={lvl}
                    className={`filter-pill ${zoneFilter === lvl ? 'filter-pill-active' : ''}`}
                    onClick={() => setZoneFilter(lvl)}
                  >
                    {lvl.toUpperCase()} (
                    {lvl === 'all'
                      ? zones.length
                      : zones.filter(z => z.risk_level === lvl).length}
                    )
                  </button>
                ))}
              </div>

              <button className="btn btn-primary" onClick={openNewZoneModal}>
                <MdAdd /> Add Safety Zone
              </button>
            </div>
          </div>

          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Zone Name</th>
                  <th>Coordinates</th>
                  <th>Risk Level</th>
                  <th>Risk Score</th>
                  <th>Hazards / Description</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredZones.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: '#8b949e' }}>
                      No safety zones found for risk level "{zoneFilter}".
                    </td>
                  </tr>
                ) : (
                  filteredZones.map(zone => (
                    <tr key={zone.id}>
                      <td>
                        <strong>{zone.name}</strong>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                        {Number(zone.latitude).toFixed(4)}, {Number(zone.longitude).toFixed(4)}
                      </td>
                      <td>
                        <span className={`badge badge-${zone.risk_level}`}>
                          {zone.risk_level}
                        </span>
                      </td>
                      <td>
                        <strong style={{ color: RISK_COLORS[zone.risk_level] || '#fff' }}>
                          {zone.risk_score} / 100
                        </strong>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 4 }}>
                          {(Array.isArray(zone.hazard_types) ? zone.hazard_types : []).map(h => (
                            <span
                              key={h}
                              style={{
                                fontSize: '0.7rem',
                                background: '#21262d',
                                padding: '2px 6px',
                                borderRadius: 4,
                                color: '#c9d1d9',
                              }}
                            >
                              {h}
                            </span>
                          ))}
                        </div>
                        {zone.description && (
                          <div style={{ fontSize: '0.75rem', color: '#8b949e' }}>
                            {zone.description}
                          </div>
                        )}
                      </td>
                      <td>
                        <button
                          onClick={() => handleToggleZoneActive(zone)}
                          className="btn-action"
                          style={{
                            background: zone.is_active ? 'rgba(46, 213, 115, 0.15)' : 'rgba(139, 148, 158, 0.15)',
                            color: zone.is_active ? '#2ed573' : '#8b949e',
                            border: `1px solid ${zone.is_active ? 'rgba(46, 213, 115, 0.3)' : 'rgba(139, 148, 158, 0.3)'}`,
                          }}
                        >
                          {zone.is_active ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td>
                        <div className="btn-action-group">
                          <button
                            className="btn-action btn-action-subtle"
                            onClick={() => openEditZoneModal(zone)}
                            title="Edit Zone"
                          >
                            <MdEdit />
                          </button>
                          <button
                            className="btn-action btn-action-danger"
                            onClick={() => handleDeleteZone(zone.id, zone.name)}
                            title="Delete Zone"
                          >
                            <MdDelete />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB 4: TOURISTS & USER REGISTRY ─────────────────────────── */}
      {activeTab === 'users' && (
        <div className="admin-card">
          <div className="admin-card-header">
            <div className="admin-card-title">
              <MdGroup style={{ color: '#58a6ff' }} />
              Registered Tourists & System Users
            </div>

            <div className="search-input-box">
              <MdSearch style={{ color: '#8b949e' }} />
              <input
                type="text"
                placeholder="Search by name, email, country..."
                value={userSearch}
                onChange={e => setUserSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Contact Phone</th>
                  <th>Nationality</th>
                  <th>Trips Created</th>
                  <th>SOS Triggered</th>
                  <th>Last Seen</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '2rem', color: '#8b949e' }}>
                      No users found matching "{userSearch}".
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map(u => (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.name}</strong>
                        <div style={{ fontSize: '0.75rem', color: '#8b949e' }}>{u.email}</div>
                      </td>
                      <td>
                        <span className={`badge badge-${u.role}`}>{u.role}</span>
                      </td>
                      <td style={{ fontSize: '0.85rem' }}>{u.phone || '—'}</td>
                      <td style={{ fontSize: '0.85rem' }}>{u.nationality || '—'}</td>
                      <td>
                        <strong>{u.tripCount || 0}</strong>
                      </td>
                      <td>
                        <strong style={{ color: u.sosCount > 0 ? '#ff4757' : '#8b949e' }}>
                          {u.sosCount || 0}
                        </strong>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#8b949e' }}>
                        {u.last_seen ? new Date(u.last_seen).toLocaleDateString() : 'Never'}
                      </td>
                      <td>
                        {u.id === user?.id ? (
                          <span style={{ fontSize: '0.75rem', color: '#8b949e' }}>Current Admin</span>
                        ) : (
                          <div className="btn-action-group">
                            <button
                              className="btn-action btn-action-subtle"
                              onClick={() => loadUserSessions(u)}
                            >
                              Sessions
                            </button>
                            <button
                              className={`btn-action ${u.role === 'tourist' ? 'btn-action-danger' : 'btn-action-subtle'}`}
                              onClick={() => u.role === 'tourist' ? handleRemoveTourist(u) : handleToggleUserRole(u)}
                            >
                              {u.role === 'admin' ? 'Demote to Tourist' : 'Remove'}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── MODAL: ADD / EDIT SAFETY ZONE ────────────────────────────── */}
      {zoneModalOpen && (
        <div className="admin-modal-backdrop" onClick={() => setZoneModalOpen(false)}>
          <div className="admin-modal" onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>{editingZone ? 'Edit Safety Zone' : 'Add New Safety Zone'}</h3>
              <button className="btn-close-modal" onClick={() => setZoneModalOpen(false)}>
                <MdClose />
              </button>
            </div>

            <form onSubmit={handleSaveZone}>
              <div className="admin-modal-body">
                <div className="admin-form-group">
                  <label>Zone / Location Name *</label>
                  <input
                    type="text"
                    required
                    className="admin-form-input"
                    placeholder="e.g. Connaught Place, Central Delhi"
                    value={zoneForm.name}
                    onChange={e => setZoneForm({ ...zoneForm, name: e.target.value })}
                  />
                </div>

                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label>Latitude *</label>
                    <input
                      type="number"
                      step="any"
                      required
                      className="admin-form-input"
                      placeholder="e.g. 28.6315"
                      value={zoneForm.latitude}
                      onChange={e => setZoneForm({ ...zoneForm, latitude: e.target.value })}
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Longitude *</label>
                    <input
                      type="number"
                      step="any"
                      required
                      className="admin-form-input"
                      placeholder="e.g. 77.2167"
                      value={zoneForm.longitude}
                      onChange={e => setZoneForm({ ...zoneForm, longitude: e.target.value })}
                    />
                  </div>
                </div>

                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label>Risk Level</label>
                    <select
                      className="admin-form-select"
                      value={zoneForm.risk_level}
                      onChange={e => setZoneForm({ ...zoneForm, risk_level: e.target.value })}
                    >
                      <option value="low">Low Risk</option>
                      <option value="moderate">Moderate Risk</option>
                      <option value="high">High Risk</option>
                      <option value="critical">Critical Risk</option>
                    </select>
                  </div>

                  <div className="admin-form-group">
                    <label>Risk Score (0 - 100): {zoneForm.risk_score}</label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      style={{ width: '100%', marginTop: '0.5rem' }}
                      value={zoneForm.risk_score}
                      onChange={e => setZoneForm({ ...zoneForm, risk_score: e.target.value })}
                    />
                  </div>
                </div>

                <div className="admin-form-group">
                  <label>Hazard Types (Comma-separated)</label>
                  <input
                    type="text"
                    className="admin-form-input"
                    placeholder="e.g. theft, scam, crowd, traffic, terrain"
                    value={zoneForm.hazard_types}
                    onChange={e => setZoneForm({ ...zoneForm, hazard_types: e.target.value })}
                  />
                </div>

                <div className="admin-form-group">
                  <label>Description & Safety Advisory</label>
                  <textarea
                    rows="3"
                    className="admin-form-textarea"
                    placeholder="Describe specific safety risks and recommended tourist precautions..."
                    value={zoneForm.description}
                    onChange={e => setZoneForm({ ...zoneForm, description: e.target.value })}
                  />
                </div>

                <div className="admin-form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    id="zone-active-check"
                    checked={zoneForm.is_active}
                    onChange={e => setZoneForm({ ...zoneForm, is_active: e.target.checked })}
                  />
                  <label htmlFor="zone-active-check" style={{ margin: 0, textTransform: 'none' }}>
                    Active Zone (Visible in safety calculations and hazard feeds)
                  </label>
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="btn btn-action-subtle"
                  onClick={() => setZoneModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingZone ? 'Save Changes' : 'Create Zone'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: RESOLVE EMERGENCY SOS ─────────────────────────────── */}
      {resolveModalOpen && (
        <div className="admin-modal-backdrop" onClick={() => setResolveModalOpen(false)}>
          <div className="admin-modal" onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>Resolve Emergency SOS Incident</h3>
              <button className="btn-close-modal" onClick={() => setResolveModalOpen(false)}>
                <MdClose />
              </button>
            </div>

            <form onSubmit={handleResolveSubmit}>
              <div className="admin-modal-body">
                <p style={{ fontSize: '0.9rem', color: '#c9d1d9', marginBottom: '1rem' }}>
                  Confirm resolution of incident for{' '}
                  <strong>{selectedEmergency?.user?.name || 'Tourist'}</strong> at{' '}
                  {selectedEmergency?.address || 'reported coordinates'}.
                </p>

                <div className="admin-form-group">
                  <label>Responder Notes & Actions Taken *</label>
                  <textarea
                    required
                    rows="4"
                    className="admin-form-textarea"
                    placeholder="Detail response actions (e.g. Dispatched local ambulance #108; Tourist contacted family and confirmed safe)..."
                    value={responderNote}
                    onChange={e => setResponderNote(e.target.value)}
                  />
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="btn btn-action-subtle"
                  onClick={() => setResolveModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-action btn-action-resolve">
                  <MdCheckCircle /> Mark Incident Resolved
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {sessionUser && (
        <div className="admin-modal-backdrop" onClick={() => setSessionUser(null)}>
          <div className="admin-modal admin-sessions-modal" onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <h3>Login Sessions</h3>
                <p className="admin-sessions-subtitle">{sessionUser.name} · {sessionUser.email}</p>
              </div>
              <button className="btn-close-modal" onClick={() => setSessionUser(null)} aria-label="Close sessions">
                <MdClose />
              </button>
            </div>
            <div className="admin-modal-body">
              {sessionsError && <p className="admin-sessions-error" role="alert">{sessionsError}</p>}
              {sessionsLoading ? (
                <p className="admin-sessions-empty">Loading active sessions…</p>
              ) : userSessions.length === 0 ? (
                <p className="admin-sessions-empty">No active login sessions.</p>
              ) : (
                <div className="admin-sessions-list">
                  {userSessions.map(session => (
                    <article className="admin-session-card" key={session.id}>
                      <div className="admin-session-details">
                        <strong>{session.user_agent || 'Unknown browser or device'}</strong>
                        <span>IP address: {session.ip_address || 'Unavailable'}</span>
                        <span>Last active: {new Date(session.last_seen_at).toLocaleString()}</span>
                        <span>Signed in: {new Date(session.createdAt).toLocaleString()}</span>
                        <span>Expires: {new Date(session.expires_at).toLocaleString()}</span>
                      </div>
                      <button
                        className="btn-action btn-action-danger"
                        disabled={revokingSessionId !== null}
                        onClick={() => handleRevokeUserSession(session)}
                      >
                        {revokingSessionId === session.id ? 'Ending…' : 'End Session'}
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </div>
            <div className="admin-modal-footer">
              <button
                type="button"
                className="btn-action btn-action-danger"
                disabled={!userSessions.length || revokingSessionId !== null}
                onClick={handleRevokeAllUserSessions}
              >
                {revokingSessionId === 'all' ? 'Ending Sessions…' : 'End All Sessions'}
              </button>
              <button type="button" className="btn-action btn-action-subtle" onClick={() => setSessionUser(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
