import axios from 'axios'

const api = axios.create({
  baseURL: '/api'
})

// Add token to every request if it exists
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('toursafe_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || ''
    if (
      error.response?.status === 401 &&
      error.config?.headers?.Authorization &&
      !requestUrl.startsWith('/auth/')
    ) {
      window.dispatchEvent(new Event('toursafe:session-expired'))
    }
    return Promise.reject(error)
  }
)

export default api

// Auth
export const loginUser = (data) => api.post(`/auth/login`, data)
export const registerUser = (data) => api.post(`/auth/register`, data)
export const logoutUser = (token) => api.post('/auth/logout', {}, {
  headers: { Authorization: `Bearer ${token}` },
})
export const forgotPassword = (email) => api.post(`/auth/forgot-password`, { email })

// Safety
export const getSafetyScore = (location, lat, lng, countryCode) => api.post(`/safety/score`, { location, lat, lng, countryCode })
export const getRiskAnalysis = (destination, lat, lng, countryCode) => api.post(`/safety/risk`, { destination, lat, lng, countryCode })
export const getHazardZones = () => api.get(`/safety/hazards`)
export const getNearbyServices = (lat, lng, cat) => api.get(`/safety/nearby-services?lat=${lat}&lng=${lng}&cat=${cat || ''}`)
export const searchLocation = (query) => api.get(`/safety/search-location?q=${encodeURIComponent(query)}`)
export const getCrowdStatus = (lat, lng) => api.get(`/safety/crowd?lat=${lat}&lng=${lng}`)

// Emergency
export const sendSOS = (data) => api.post(`/emergency/sos`, data)
export const getNearbyHelp = (lat, lng) => api.get(`/emergency/nearby?lat=${lat}&lng=${lng}`)

// Travel
export const createTripPlan = (data) => api.post(`/travel/plan`, data)
export const getMyTrips = () => api.get(`/travel/trips`)
export const getTripById = (id) => api.get(`/travel/trips/${id}`)
export const generateTripPlan = (data) => api.post(`/travel/generate`, data)
export const regenerateTripPlan = (id, data = {}) => api.post(`/travel/trips/${id}/regenerate`, data)
export const updateTrip = (id, data) => api.put(`/travel/trips/${id}`, data)
export const deleteTrip = (id) => api.delete(`/travel/trips/${id}`)



// AI Chat
export const sendChatMessage = (message, history) => api.post(`/ai/chat`, { message, history })

// Support Chat
export const getSupportMessages = () => api.get(`/support/messages`)
export const sendSupportMessage = (message) => api.post(`/support/messages`, { message })
export const getAdminSupportConversations = () => api.get(`/admin/support/conversations`)
export const getAdminSupportMessages = (userId) => api.get(`/admin/support/conversations/${userId}/messages`)
export const markAdminSupportConversationRead = (userId) => api.patch(`/admin/support/conversations/${userId}/read`)
export const updateAdminSupportSession = (userId, status) => api.patch(`/admin/support/conversations/${userId}/session`, { status })
export const sendAdminSupportReply = (userId, message) => api.post(`/admin/support/conversations/${userId}/messages`, { message })

// User Profile
export const getProfile = () => api.get(`/user/profile`)
export const updateProfile = (data) => api.put(`/user/profile`, data)
export const getUserStats = () => api.get(`/user/stats`)

// Admin APIs
export const getAdminStats = () => api.get(`/admin/stats`)
export const getAdminEmergencies = (params) => api.get(`/admin/emergencies`, { params })
export const updateEmergencyStatus = (id, data) => api.patch(`/admin/emergencies/${id}`, data)
export const getAdminZones = () => api.get(`/admin/zones`)
export const createSafetyZone = (data) => api.post(`/admin/zones`, data)
export const updateSafetyZone = (id, data) => api.put(`/admin/zones/${id}`, data)
export const deleteSafetyZone = (id) => api.delete(`/admin/zones/${id}`)
export const getAdminUsers = () => api.get(`/admin/users`)
export const updateUserRole = (id, role) => api.patch(`/admin/users/${id}/role`, { role })
export const removeAdminTourist = (id) => api.delete(`/admin/users/${id}`)
export const getAdminUserSessions = (id) => api.get(`/admin/users/${id}/sessions`)
export const revokeAdminUserSession = (userId, sessionId) => api.delete(`/admin/users/${userId}/sessions/${sessionId}`)
export const revokeAdminUserSessions = (userId) => api.delete(`/admin/users/${userId}/sessions`)
export const getAdminTrips = () => api.get(`/admin/trips`)
export const getAdminResponseTeams = () => api.get(`/admin/response-teams`)
export const updateAdminResponseTeam = (id, data) => api.patch(`/admin/response-teams/${id}`, data)
export const getAdminNotifications = () => api.get(`/admin/notifications`)
export const broadcastAdminAlert = (data) => api.post(`/admin/notifications/broadcast`, data)
export const setAdminAlertVisibility = (id, visible) => api.patch(`/admin/notifications/${id}/visibility`, { visible })
export const markAdminNotificationsRead = () => api.patch(`/admin/notifications/read`)
export const getAdminReports = (range = '7days') => api.get(`/admin/reports`, { params: { range } })
