import { BrowserRouter, Routes, Route, Navigate, useSearchParams } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { LocationProvider } from './context/LocationContext'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import AdminDashboard from './pages/AdminDashboard'
import RiskAnalysis from './pages/RiskAnalysis'
import EmergencySOS from './pages/EmergencySOS'
import TravelPlanner from './pages/TravelPlanner'
import Profile from './pages/Profile'
import NearbyPlaces from './pages/NearbyPlaces'
import ResponseTeam from './pages/ResponseTeam'
import AdminReports from './pages/AdminReports'
import AdminNotifications from './pages/AdminNotifications'
import AdminTrips from './pages/AdminTrips'
import AdminSupportInbox from './pages/AdminSupportInbox'
import ForgotPassword from './pages/ForgotPassword'
import Layout from './components/Layout'

function PrivateRoute({ children }) {
  const { user, token } = useAuth()
  return user && token ? children : <Navigate to="/login" replace />
}

function AdminRoute({ children }) {
  const { user, token } = useAuth()
  if (!user || !token) return <Navigate to="/login" replace />
  if (user.role !== 'admin') return <Navigate to="/app" replace />
  return children
}

function EmergencySOSRoute() {
  const { user } = useAuth()
  return user?.role === 'admin' ? <AdminDashboard initialTab="sos" /> : <EmergencySOS />
}

/**
 * Role-Based Dashboard Dispatcher:
 * - When user is admin -> opens Admin Dashboard
 * - When user is normal tourist -> opens standard Tourist Dashboard
 * - Provides admins the ability to preview tourist view with a return banner
 */
function DashboardDispatcher() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const view = searchParams.get('view')

  if (user?.role === 'admin') {
    if (view === 'tourist') {
      return (
        <div>
          <div
            style={{
              background: 'linear-gradient(90deg, #1f2937, #111827)',
              border: '1px solid rgba(255, 165, 2, 0.4)',
              borderRadius: '8px',
              margin: '1rem 1.5rem 0',
              padding: '0.75rem 1.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              color: '#ffa502',
              fontSize: '0.875rem',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}
          >
            <span>
              👁️ <strong>Admin Preview Mode:</strong> You are viewing the platform as a normal tourist.
            </span>
            <button
              onClick={() => setSearchParams({})}
              style={{
                background: '#ff4757',
                color: '#fff',
                border: 'none',
                padding: '0.4rem 0.9rem',
                borderRadius: '6px',
                fontWeight: '600',
                cursor: 'pointer',
                fontSize: '0.8rem',
              }}
            >
              Return to Admin Dashboard →
            </button>
          </div>
          <Dashboard />
        </div>
      )
    }

    return <AdminDashboard onPreviewTourist={() => setSearchParams({ view: 'tourist' })} />
  }

  return <Dashboard />
}

export default function App() {
  return (
    <AuthProvider>
      <LocationProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route
              path="/app"
              element={
                <PrivateRoute>
                  <Layout />
                </PrivateRoute>
              }
            >
              {/* Intelligent role-based dashboard landing */}
              <Route index element={<DashboardDispatcher />} />

              {/* Dedicated admin route protected with role guard */}
              <Route
                path="admin"
                element={
                  <AdminRoute>
                    <AdminDashboard initialTab="overview" onPreviewTourist={() => {}} />
                  </AdminRoute>
                }
              />
              <Route
                path="admin/overview"
                element={
                  <AdminRoute>
                    <AdminDashboard initialTab="overview" onPreviewTourist={() => {}} />
                  </AdminRoute>
                }
              />
              <Route path="admin/trips" element={<AdminRoute><AdminTrips /></AdminRoute>} />
              <Route path="admin/emergency-center" element={<AdminRoute><AdminDashboard initialTab="sos" onPreviewTourist={() => {}} /></AdminRoute>} />
              <Route path="admin/active-sos" element={<AdminRoute><Navigate to="/app/admin/emergency-center" replace /></AdminRoute>} />
              <Route path="admin/incidents" element={<AdminRoute><Navigate to="/app/admin/emergency-center" replace /></AdminRoute>} />
              <Route path="admin/history" element={<AdminRoute><Navigate to="/app/admin/emergency-center" replace /></AdminRoute>} />
              <Route path="admin/safety" element={<AdminRoute><AdminDashboard initialTab="overview" onPreviewTourist={() => {}} /></AdminRoute>} />
              <Route path="admin/map" element={<AdminRoute><AdminDashboard initialTab="overview" onPreviewTourist={() => {}} /></AdminRoute>} />
              <Route
                path="admin/zones"
                element={
                  <AdminRoute>
                    <AdminDashboard initialTab="zones" onPreviewTourist={() => {}} />
                  </AdminRoute>
                }
              />
              <Route
                path="admin/users"
                element={
                  <AdminRoute>
                    <AdminDashboard initialTab="users" onPreviewTourist={() => {}} />
                  </AdminRoute>
                }
              />
              <Route
                path="admin/response-team"
                element={
                  <AdminRoute>
                    <ResponseTeam />
                  </AdminRoute>
                }
              />
              <Route path="admin/reports" element={<AdminRoute><AdminReports /></AdminRoute>} />
              <Route path="admin/notifications" element={<AdminRoute><AdminNotifications /></AdminRoute>} />
              <Route path="admin/support" element={<AdminRoute><AdminSupportInbox /></AdminRoute>} />

              {/* Feature routes */}
              <Route path="risk" element={<RiskAnalysis />} />
              <Route path="sos" element={<EmergencySOSRoute />} />
              <Route path="planner" element={<TravelPlanner />} />
              <Route path="nearby" element={<NearbyPlaces />} />
              <Route path="profile" element={<Profile />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </LocationProvider>
    </AuthProvider>
  )
}
