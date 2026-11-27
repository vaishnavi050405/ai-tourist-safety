import { createContext, useContext, useState, useEffect } from 'react'
import api, { logoutUser } from '../services/api'

const AuthContext = createContext(null)
const USER_STORAGE_KEY = 'toursafe_user'
const TOKEN_STORAGE_KEY = 'toursafe_token'

function readStoredSession() {
  const storedUser = localStorage.getItem(USER_STORAGE_KEY)
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)

  if (!storedUser || !token) {
    return { user: null, token: null }
  }

  try {
    return { user: JSON.parse(storedUser), token }
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error

    console.error('Unable to restore saved session:', error)
    localStorage.removeItem(USER_STORAGE_KEY)
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    return { user: null, token: null }
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readStoredSession)
  const { user, token } = session
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key !== USER_STORAGE_KEY && event.key !== TOKEN_STORAGE_KEY && event.key !== null) {
        return
      }

      setSession(readStoredSession())
    }

    const handleSessionExpired = () => {
      localStorage.removeItem(USER_STORAGE_KEY)
      localStorage.removeItem(TOKEN_STORAGE_KEY)
      setSession({ user: null, token: null })
    }

    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('toursafe:session-expired', handleSessionExpired)
    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('toursafe:session-expired', handleSessionExpired)
    }
  }, [])
  
  const login = async (email, password) => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await api.post('/auth/login', { email, password })
      setSession({ user: data.user, token: data.token })
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user))
      localStorage.setItem(TOKEN_STORAGE_KEY, data.token)
      return true
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed')
      return false
    } finally {
      setLoading(false)
    }
  }

  const register = async (name, email, password, phone, nationality) => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await api.post('/auth/register', { name, email, password, phone, nationality })
      setSession({ user: data.user, token: data.token })
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user))
      localStorage.setItem(TOKEN_STORAGE_KEY, data.token)
      return true
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed')
      return false
    } finally {
      setLoading(false)
    }
  }

  const updateUser = (updatedUser) => {
    setSession((currentSession) => ({ ...currentSession, user: updatedUser }))
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser))
  }

  const logout = async () => {
    const currentToken = session.token
    setSession({ user: null, token: null })
    localStorage.removeItem(USER_STORAGE_KEY)
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    if (currentToken) {
      await logoutUser(currentToken)
    }
  }

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      error,
      login,
      register,
      updateUser,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
