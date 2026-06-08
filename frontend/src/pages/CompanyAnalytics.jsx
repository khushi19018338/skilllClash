import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getCompanyAnalytics } from '../api/client'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend,
} from 'recharts'

export default function CompanyAnalytics() {
  const { id }  = useParams()
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getCompanyAnalytics(id).then(r => setData(r.data)).finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="page" style={{ color: 'var(--text-muted)' }}>Loading analytics...</div>
  if (!data)   return <div className="page"><p className="error-msg">No data found</p></div>

  const gapBar  = data.top_skill_gaps.map(s => ({ name: s.name.length > 14 ? s.name.slice(0,14)+'…' : s.name, count: s.count }))
  const satBar  = data.top_satisfied.map(s => ({ name: s.name.length > 14 ? s.name.slice(0,14)+'…' : s.name, count: s.count }))
  const pieData = [
    { name: 'Not Ready (0-30%)',    value: data.readiness_buckets['0-30'],   fill: '#ef4444' },
    { name: 'Developing (30-60%)',  value: data.readiness_buckets['30-60'],  fill: '#eab308' },
    { name: 'Ready (60-100%)',      value: data.readiness_buckets['60-100'], fill: '#22c55e' },
  ].filter(d => d.value > 0)

  const tooltipStyle = {
    contentStyle: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px' },
    labelStyle:   { color: 'var(--text-primary)' },
  }

  return (
    <div className="page">
      <h1 style={{ fontWeight: 800, fontSize: '28px', marginBottom: '4px' }}>Company Analytics</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>Workforce skill intelligence</p>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        {[
          { label: 'Employees',      value: data.total_employees,                    color: 'var(--accent)'  },
          { label: 'Job Postings',   value: data.total_jobs,                         color: 'var(--text-primary)' },
          { label: 'Roadmaps',       value: data.total_roadmaps,                     color: 'var(--accent)'  },
          { label: 'Avg Readiness',  value: `${Math.round(data.avg_coverage * 100)}%`, color: data.avg_coverage > 0.6 ? 'var(--green)' : 'var(--yellow)' },
        ].map(s => (
          <div key={s.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '28px', fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Charts row 1 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        {/* Readiness pie */}
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: '20px' }}>Team Readiness Distribution</h3>
          {pieData.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No roadmap data yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${Math.round(percent * 100)}%`}>
                  {pieData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Pie>
                <Legend iconType="circle" iconSize={10} wrapperStyle={{ fontSize: '12px' }} />
                <Tooltip {...tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top gaps bar */}
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: '20px' }}>Most Common Skill Gaps</h3>
          {gapBar.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No gap data yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={gapBar} layout="vertical">
                <XAxis type="number" stroke="var(--text-muted)" fontSize={11} />
                <YAxis type="category" dataKey="name" stroke="var(--text-muted)" fontSize={11} width={90} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="count" fill="#ef4444" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="card">
        <h3 style={{ fontWeight: 700, marginBottom: '20px' }}>Top Satisfied Skills Across Team</h3>
        {satBar.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No data yet</p>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={satBar}>
              <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} />
              <YAxis stroke="var(--text-muted)" fontSize={11} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="count" fill="#22c55e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}