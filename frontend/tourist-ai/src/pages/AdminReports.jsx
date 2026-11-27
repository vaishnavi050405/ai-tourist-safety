import { useEffect, useState } from 'react'
import { MdBarChart, MdDownload, MdTrendingUp } from 'react-icons/md'
import { getAdminReports } from '../services/api'
import './AdminReports.css'

export default function AdminReports() {
  const [range, setRange] = useState('7days')
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    getAdminReports(range)
      .then(({ data }) => { if (data?.success) setReport(data.data) })
      .finally(() => setLoading(false))
  }, [range])

  return (
    <div className="admin-report-page">
      <header className="admin-report-header">
        <div><span>ADMIN ANALYTICS</span><h1>Reports & Analytics</h1><p>Operational reporting based on TourSafe AI records.</p></div>
        <button className="report-export" onClick={() => window.print()}><MdDownload /> Export / Print</button>
      </header>
      <div className="report-filters">{[['today', 'Today'], ['7days', '7 Days'], ['30days', '30 Days']].map(([value, label]) => <button key={value} className={range === value ? 'active' : ''} onClick={() => setRange(value)}>{label}</button>)}</div>
      {loading ? <div className="report-empty">Loading report data...</div> : report && <>
        <section className="report-metrics">
          <div><span>Average response time</span><strong>{report.avgResponseTime}</strong></div>
          <div><span>Resolution success</span><strong>{report.resolutionSuccessRate}</strong></div>
          <div><span>Incident change</span><strong>{report.incidentReduction}</strong></div>
          <div><span>Total dispatches</span><strong>{report.totalDispatches}</strong></div>
        </section>
        <section className="report-grid">
          <div className="report-panel"><h2><MdTrendingUp /> Tourist registrations</h2><div className="report-bars">{report.registrationTrend.map(item => <div key={item.period}><i style={{ height: `${Math.min(100, item.tourists * 3)}%` }} /><small>{item.period.replace('Day ', 'D')}</small><b>{item.tourists}</b></div>)}</div></div>
          <div className="report-panel"><h2><MdBarChart /> Most dangerous destinations</h2>{report.dangerousDestinations.map(item => <div className="destination-row" key={item.destination}><span>{item.destination}<small>{item.incidents} incidents · {item.travelers} travelers</small></span><strong className={`risk-${item.riskLevel}`}>{item.riskLevel} · {item.score}</strong></div>)}</div>
        </section>
      </>}
    </div>
  )
}
