import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useState } from 'react'
import { useEffect } from 'react'
import { getAdminSupportConversations } from '../services/api'
import {
  MdDashboard, MdAnalytics, MdSos, MdGroup, MdHome,
  MdFlightTakeoff, MdPerson,
  MdLogout, MdMenu, MdClose, MdShield, MdPlace, MdMap, MdBarChart, MdSettings,
  MdAdminPanelSettings
} from 'react-icons/md'
import './Layout.css'

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [hasUnreadSupportMessages, setHasUnreadSupportMessages] = useState(false)

  const handleLogout = async () => {
    try {
      await logout()
    } catch (error) {
      console.error('Unable to revoke login session during logout:', error)
      window.alert('You were signed out on this device, but the server could not confirm session revocation.')
    } finally {
      navigate('/')
    }
  }

  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    if (!isAdmin) return

    let active = true
    const loadAdminBadges = async () => {
      const conversationsResult = await getAdminSupportConversations().then(
        result => ({ status: 'fulfilled', value: result }),
        reason => ({ status: 'rejected', reason }),
      )
      if (!active) return

      if (conversationsResult.status === 'fulfilled') {
        const conversations = conversationsResult.value.data?.data || []
        setHasUnreadSupportMessages(conversations.some(item => Number(item.unreadCount) > 0))
      }
    }

    loadAdminBadges()
    const interval = window.setInterval(loadAdminBadges, 5000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [isAdmin])

  const navItems = isAdmin
    ? [
        { to: '/app',                    icon: <MdHome />,              label: 'Dashboard', end: true },
        { to: '/app/admin/emergency-center', icon: <MdShield />,        label: 'Emergency Center', supportAlert: hasUnreadSupportMessages },
        { to: '/app/admin/map',            icon: <MdMap />,               label: 'Live Safety Map' },
        { to: '/app/admin/zones',         icon: <MdPlace />,             label: 'Safety Zones' },
        { to: '/app/admin/users',         icon: <MdGroup />,             label: 'Tourists' },
        { to: '/app/admin/response-team', icon: <MdGroup />,             label: 'Response Teams' },
        { to: '/app/admin/reports',       icon: <MdBarChart />,           label: 'Reports & Analytics' },
        { to: '/app/admin/trips',         icon: <MdFlightTakeoff />,     label: 'Trip Planner' },
        { to: '/app/profile',             icon: <MdSettings />,           label: 'Settings' },
      ]
    : [
        { to: '/app',         icon: <MdDashboard />,          label: 'Dashboard', end: true },
        { to: '/app/risk',    icon: <MdAnalytics />,          label: 'Risk Analysis' },
        { to: '/app/sos',     icon: <MdSos />,                label: 'Emergency SOS' },
        { to: '/app/planner', icon: <MdFlightTakeoff />,      label: 'Travel Planner' },
        { to: '/app/nearby',  icon: <MdPlace />,              label: 'Nearby Places' },
        { to: '/app/profile', icon: <MdPerson />,             label: 'Profile' },
      ]

  return (
    <div className="layout">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        {/* Logo */}
        <div className="sidebar-logo">
          <div className={`logo-icon ${isAdmin ? 'logo-icon-admin' : ''}`}>
            {isAdmin ? <MdAdminPanelSettings /> : <MdShield />}
          </div>
          <div>
            <span className="logo-text">TourSafe <span>AI</span></span>
            {isAdmin && <div className="admin-status-badge">ADMIN PORTAL</div>}
          </div>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {navItems.map(({ to, icon, label, end, badge, supportAlert }) => (
            <NavLink
              key={`${to}-${label}`}
              to={to}
              end={end}
              className={({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              <span className="nav-icon">{icon}</span>
              <span className="nav-label">{label}</span>
              {supportAlert && <span className="nav-message-dot" title="Unread tourist message" aria-label="Unread tourist message" />}
              {badge && (
                <span className="nav-badge">{badge}</span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User info */}
        <div className="sidebar-footer">
          <div className="user-info">
            <div className={`user-avatar ${isAdmin ? 'user-avatar-admin' : ''}`}>
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="user-details">
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <p className="user-name">{user?.name || (isAdmin ? 'Admin' : 'Tourist')}</p>
                <span className={`user-role-badge ${isAdmin ? 'badge-role-admin' : 'badge-role-tourist'}`}>
                  {isAdmin ? 'ADMIN' : 'TOURIST'}
                </span>
              </div>
              <p className="user-email">{user?.email || ''}</p>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout} title="Logout">
            <MdLogout />
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="layout-main">
        {/* Top bar (mobile) */}
        <header className="topbar">
          <button className="hamburger" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? <MdClose /> : <MdMenu />}
          </button>
          <div className="topbar-logo">
            <MdShield /> TourSafe AI {isAdmin && <span className="topbar-admin-tag">ADMIN</span>}
          </div>
          <button className="topbar-logout" onClick={handleLogout} title="Logout">
            <MdLogout />
          </button>
        </header>

        {/* Page content */}
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
