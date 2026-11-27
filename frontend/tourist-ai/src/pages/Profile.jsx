import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { getProfile, updateProfile, getUserStats } from '../services/api'
import { MdLocationOn, MdFlightTakeoff, MdAdd, MdShield, MdPerson, MdEmail, MdPhone, MdPublic } from 'react-icons/md'
import './Profile.css'

export default function Profile() {
  const { user, updateUser } = useAuth()
  const [profileData, setProfileData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savedMessage, setSavedMessage] = useState('')
  const [userStats, setUserStats] = useState({ trips: 0, sos: 0 })

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    nationality: '',
    preferences: { notifications: true, language: 'en', theme: 'dark' }
  })

  useEffect(() => {
    fetchProfile()
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const { data } = await getUserStats()
      if (data && data.success) {
        setUserStats(data.data)
      }
    } catch (err) {}
  }

  const fetchProfile = async () => {
    try {
      const { data } = await getProfile()
      if (data && data.data) {
        setProfileData(data.data)
        setFormData({
          name: data.data.name || '',
          phone: data.data.phone || '',
          nationality: data.data.nationality || '',
          preferences: data.data.preferences || { notifications: true, language: 'en', theme: 'dark' }
        })
      }
    } catch (err) {
      console.error('Error fetching profile:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handlePrefChange = (e) => {
    setFormData({
      ...formData,
      preferences: { ...formData.preferences, notifications: e.target.checked }
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { data } = await updateProfile(formData)
      if (data && data.success) {
        setSavedMessage('Profile updated successfully!')
        setTimeout(() => setSavedMessage(''), 3000)
        if (data.data.name !== user.name) {
          updateUser({ ...user, name: data.data.name })
        }
      }
    } catch (err) {
      console.error('Error updating profile:', err)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="profile-page">Loading profile...</div>
  }

  const initials = profileData?.name ? profileData.name.charAt(0).toUpperCase() : 'U'

  return (
    <div className="profile-container animate-fadeIn">
      {/* Profile Hero Header */}
      <div className="profile-hero-section">
        <div className="profile-banner">
          <div className="banner-overlay"></div>
        </div>
        <div className="profile-hero-content">
          <div className="profile-avatar-wrapper">
             <div className="profile-main-avatar">{initials}</div>
             <div className="online-indicator"></div>
          </div>
          <div className="profile-hero-text">
            <div className="p-name-row">
               <h1>{profileData?.name}</h1>
               <span className="badge-verified">Verified Tourist</span>
            </div>
            <p className="p-email">{profileData?.email}</p>
          </div>
          <div className="profile-hero-actions">
             {savedMessage && <div className="toast-success">{savedMessage}</div>}
          </div>
        </div>
      </div>

      <div className="profile-grid">
        {/* Left Column: Stats & Security */}
        <div className="profile-side-col">
          <div className="glass-card stat-summary-card">
             <h3>Quick Stats</h3>
             <div className="stat-pills">
                <div className="stat-pill">
                   <div className="s-icon teal"><MdFlightTakeoff /></div>
                   <div className="s-data">
                      <span className="s-num">{userStats.trips || 0}</span>
                      <span className="s-label">Planned Trips</span>
                   </div>
                </div>
             </div>
          </div>

          <div className="glass-card emergency-widget">
             <div className="widget-header">
                <h3>Emergency Contacts</h3>
                <button className="btn-icon-sm"><MdAdd /></button>
             </div>
             <div className="contact-list">
                {profileData?.emergency_contacts?.length > 0 ? (
                  profileData.emergency_contacts.map((contact, i) => (
                    <div className="contact-row" key={i}>
                      <div className="c-avatar">{contact.name.charAt(0)}</div>
                      <div className="c-info">
                        <span className="c-name">{contact.name}</span>
                        <span className="c-meta">{contact.relation} • {contact.phone}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="empty-state">No contacts added</div>
                )}
             </div>
          </div>
        </div>

        {/* Right Column: Settings Form */}
        <div className="profile-main-col">
          <div className="glass-card settings-card">
             <div className="settings-header">
                <h3>Account Settings</h3>
                <p>Update your personal information and preferences</p>
             </div>

             <form onSubmit={handleSubmit} className="settings-form">
                <div className="form-row">
                   <div className="input-group-modern">
                      <label>Full Name</label>
                      <input 
                        type="text" 
                        name="name"
                        value={formData.name} 
                        onChange={handleChange}
                        required
                        placeholder="John Doe"
                      />
                   </div>
                   <div className="input-group-modern">
                      <label>Phone Number</label>
                      <input 
                        type="text" 
                        name="phone"
                        value={formData.phone} 
                        onChange={handleChange}
                        placeholder="+1 234 567 890"
                      />
                   </div>
                </div>

                <div className="input-group-modern">
                   <label>Nationality</label>
                   <input 
                     type="text" 
                     name="nationality"
                     value={formData.nationality} 
                     onChange={handleChange}
                     placeholder="e.g. American, Indian"
                   />
                </div>

                <div className="preferences-section">
                   <h4>Security & Privacy</h4>
                   <div className="preference-toggle-card">
                      <div className="pref-info">
                         <strong>Safety Alerts</strong>
                         <p>Get real-time notifications about local high-risk zones</p>
                      </div>
                      <label className="modern-toggle">
                        <input 
                          type="checkbox" 
                          checked={formData.preferences?.notifications} 
                          onChange={handlePrefChange} 
                        />
                        <span className="toggle-track"></span>
                      </label>
                   </div>
                </div>

                <div className="form-actions">
                   <button 
                     type="submit" 
                     className="btn-premium" 
                     disabled={saving}
                   >
                     {saving ? (
                        <>
                           <div className="spinner-xs"></div>
                           Saving...
                        </>
                     ) : 'Update Profile'}
                   </button>
                </div>
             </form>
          </div>
        </div>
      </div>
    </div>
  )
}
