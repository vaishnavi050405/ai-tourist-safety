import {
  MdAccessTime,
  MdCheckCircle,
  MdGroup,
  MdLocationOn,
  MdPhone,
  MdSecurity,
} from 'react-icons/md'
import { useEffect, useState } from 'react'
import { getAdminResponseTeams, updateAdminResponseTeam } from '../services/api'
import './ResponseTeam.css'

export default function ResponseTeam() {
  const [responseUnits, setResponseUnits] = useState([])
  const [summary, setSummary] = useState([])
  const [loading, setLoading] = useState(true)

  const loadTeams = async () => {
    try {
      const { data } = await getAdminResponseTeams()
      if (data?.success) {
        setResponseUnits(data.data)
        setSummary(data.summary || [])
      }
    } catch (err) {
      console.error('Failed to load response teams:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadTeams() }, [])

  const changeStatus = async (team) => {
    const nextStatus = team.status === 'offline' ? 'available' : 'offline'
    await updateAdminResponseTeam(team.id, { status: nextStatus })
    await loadTeams()
  }

  return (
    <div className="response-team-page">
      <header className="response-team-header">
        <div className="response-team-heading">
          <div className="response-team-icon"><MdGroup /></div>
          <div>
            <div className="response-team-eyebrow">ADMIN OPERATIONS</div>
            <h1>Response Team</h1>
            <p>Coordinate the people and services supporting tourist safety incidents.</p>
          </div>
        </div>
        <div className="response-team-status">
          <MdCheckCircle /> All units operational
        </div>
      </header>

      <section className="response-team-summary">
        <div className="response-summary-card">
          <span className="response-summary-label">Active units</span>
          <strong>{responseUnits.filter(team => team.status !== 'offline').length}</strong>
          <span className="response-summary-note">Configured units online</span>
        </div>
        <div className="response-summary-card">
          <span className="response-summary-label">Coverage</span>
          <strong>{responseUnits.length}</strong>
          <span className="response-summary-note">Units in roster</span>
        </div>
        <div className="response-summary-card">
          <span className="response-summary-label">Escalation line</span>
          <strong>{responseUnits.reduce((count, team) => count + Number(team.members || 0), 0)}</strong>
          <span className="response-summary-note">Rostered responders</span>
        </div>
      </section>

      <section className="response-team-section">
        <div className="response-section-heading">
          <div>
            <h2>Operational units</h2>
            <p>Teams available for active SOS dispatch and follow-up.</p>
          </div>
          <span className="response-updated"><MdAccessTime /> Live status</span>
        </div>

        <div className="response-unit-grid">
          {loading && <div className="ops-empty">Loading response team roster...</div>}
          {!loading && responseUnits.map((unit, index) => (
            <article className="response-unit-card" key={unit.id}>
              <div className={`response-unit-icon response-unit-icon-${index % 4 === 0 ? 'red' : index % 4 === 1 ? 'green' : index % 4 === 2 ? 'blue' : 'orange'}`}>
                {unit.type === 'police' ? <MdSecurity /> : <MdGroup />}
              </div>
              <div className="response-unit-content">
                <div className="response-unit-title-row">
                  <h3>{unit.name}</h3>
                  <span className={`response-availability response-status-${unit.status}`}><MdCheckCircle /> {unit.status}</span>
                </div>
                <p>{unit.category} · {unit.lead}</p>
                <div className="response-unit-meta">
                  <span><MdLocationOn /> {unit.location}</span>
                  <span><MdPhone /> {unit.contact}</span>
                </div>
                <div className="response-unit-assignment">{unit.current_assignment || 'Available for assignment'}</div>
                <button className="response-status-button" onClick={() => changeStatus(unit)}>
                  Set {unit.status === 'offline' ? 'Available' : 'Offline'}
                </button>
              </div>
            </article>
          ))}
        </div>
        <div className="response-summary-list">
          {summary.map(item => <span key={item.category}>{item.category}: {item.detail}</span>)}
        </div>
      </section>
    </div>
  )
}
