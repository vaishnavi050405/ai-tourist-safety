import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MdArrowForward, MdEmail, MdLock, MdShield } from 'react-icons/md'
import api from '../services/api'
import './Auth.css'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const handleSubmit = async event => {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const { data } = await api.post('/auth/forgot-password', {
        email: email.trim(),
        newPassword,
      })
      setMessage(data.message || 'Your password has been reset successfully.')
      setDone(true)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to process your request. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
      </div>

      <div className="auth-card animate-fadeInUp">
        <div className="auth-logo">
          <div className="auth-logo-icon"><MdShield /></div>
          <span>TourSafe <span>AI</span></span>
        </div>

        <div className="auth-header">
          <h1>{done ? 'Password Reset' : 'Forgot Password?'}</h1>
          <p>
            {done
              ? 'Your password has been updated. You can now sign in.'
              : 'Enter your email and choose a new password.'}
          </p>
        </div>

        {error && <div className="auth-error" role="alert">{error}</div>}
        {message && <div className="auth-message" role="status">{message}</div>}

        {!done && (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label className="form-label" htmlFor="reset-email">Email Address</label>
              <div className="input-wrapper">
                <span className="input-icon"><MdEmail /></span>
                <input
                  id="reset-email"
                  name="email"
                  type="email"
                  className="form-input input-with-icon"
                  placeholder="you@example.com"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  autoComplete="email"
                  maxLength={120}
                  autoCapitalize="none"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="new-password">New Password</label>
              <div className="input-wrapper">
                <span className="input-icon"><MdLock /></span>
                <input
                  id="new-password"
                  name="newPassword"
                  type="password"
                  className="form-input input-with-icon"
                  placeholder="At least 6 characters"
                  minLength={6}
                  value={newPassword}
                  onChange={event => setNewPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-full" disabled={loading}>
              {loading ? 'Please wait...' : 'Reset Password'}
              {!loading && <MdArrowForward />}
            </button>
          </form>
        )}

        <p className="auth-switch">
          Remember your password? <Link to="/login">Sign in</Link>
        </p>
        <Link to="/" className="auth-back">← Back to Home</Link>
      </div>
    </div>
  )
}
