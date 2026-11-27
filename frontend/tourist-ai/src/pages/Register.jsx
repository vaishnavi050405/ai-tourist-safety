import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { MdShield, MdPerson, MdEmail, MdLock, MdPhone, MdPublic, MdArrowForward, MdVisibility, MdVisibilityOff } from 'react-icons/md'
import './Auth.css'

const nationalityOptions = [
  'Indian',
  'American',
  'British',
  'Canadian',
  'Australian',
  'German',
  'French',
  'Italian',
  'Spanish',
  'Japanese',
  'Chinese',
  'Singaporean',
  'Emirati',
  'South African',
  'Other',
]

export default function Register() {
  const { register, loading, error } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', nationality: '', password: '', confirm: '' })
  const [showPass, setShowPass] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [localError, setLocalError] = useState('')

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async e => {
    e.preventDefault()
    if (form.password !== form.confirm) {
      setLocalError('Passwords do not match')
      return
    }
    setLocalError('')
    const ok = await register(form.name, form.email, form.password, form.phone, form.nationality)
    if (ok) navigate('/app')
  }

  const displayError = localError || error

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
          <h1>Create Account</h1>
          <p>Start traveling safely with AI assistance</p>
        </div>

        {displayError && <div className="auth-error">{displayError}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <div className="input-wrapper">
              <span className="input-icon"><MdPerson /></span>
              <input
                id="reg-name"
                name="name"
                type="text"
                className="form-input input-with-icon"
                placeholder="John Doe"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div className="input-wrapper">
              <span className="input-icon"><MdEmail /></span>
              <input
                id="reg-email"
                name="email"
                type="email"
                className="form-input input-with-icon"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Mobile Number</label>
            <div className="input-wrapper">
              <span className="input-icon"><MdPhone /></span>
              <input
                id="reg-phone"
                name="phone"
                type="tel"
                className="form-input input-with-icon"
                placeholder="+91 98765 43210"
                value={form.phone}
                onChange={handleChange}
                required
                autoComplete="tel"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Nationality</label>
            <div className="input-wrapper">
              <span className="input-icon"><MdPublic /></span>
              <select
                id="reg-nationality"
                name="nationality"
                className="form-input input-with-icon"
                value={form.nationality}
                onChange={handleChange}
                required
                autoComplete="country-name"
              >
                <option value="" disabled>Select nationality</option>
                {nationalityOptions.map(nationality => (
                  <option key={nationality} value={nationality}>{nationality}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="input-wrapper">
              <span className="input-icon"><MdLock /></span>
              <input
                id="reg-password"
                name="password"
                type={showPass ? 'text' : 'password'}
                className="form-input input-with-icon input-with-toggle"
                placeholder="Min. 8 characters"
                value={form.password}
                onChange={handleChange}
                required minLength={8}
              />
              <button type="button" className="input-toggle" onClick={() => setShowPass(!showPass)}>
                {showPass ? <MdVisibilityOff /> : <MdVisibility />}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Confirm Password</label>
            <div className="input-wrapper">
              <span className="input-icon"><MdLock /></span>
              <input
                id="reg-confirm"
                name="confirm"
                type={showConfirm ? 'text' : 'password'}
                className="form-input input-with-icon input-with-toggle"
                placeholder="Re-enter password"
                value={form.confirm}
                onChange={handleChange}
                required
              />
              <button type="button" className="input-toggle" onClick={() => setShowConfirm(!showConfirm)}>
                {showConfirm ? <MdVisibilityOff /> : <MdVisibility />}
              </button>
            </div>
          </div>

          <button
            id="reg-submit"
            type="submit"
            className="btn btn-primary w-full"
            disabled={loading}
            style={{height: '50px', fontSize: '1rem'}}
          >
            {loading ? <span className="spinner" style={{width:22,height:22}} /> : <>Create Account <MdArrowForward /></>}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
        <Link to="/" className="auth-back">← Back to Home</Link>
      </div>
    </div>
  )
}
