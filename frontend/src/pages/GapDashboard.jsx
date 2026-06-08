import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getRoadmap } from '../api/client'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts'

export default function GapDashboard() {
  const { id }  = useParams()
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getRoadmap(id).then(r => setData(r.data)).finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="page" style={{ color: 'var(--text-muted)' }}>Loading...</div>
  if (!data)   return <div className="page"><p className="error-msg">Not found</p></div>

  const gap      = data.gap_analysis || {}
  const gaps     = gap.gaps || []
  const satisfied = gap.satisfied || []
  const coverage = Math.round((gap.coverage_score || 0) * 100)

  const barData = gaps.map(g => ({
    name:  g.name.length > 12 ? g.name.slice(0, 12) + '…' : g.name,
    score: g.gap_score,
    fill:  g.status === 'MISSING' ? '#ef4444' : '#eab308',
  }))

  const radarData = [...gaps.slice(0, 6), ...satisfied.slice(0, 3)].map(g => ({
    skill:   g.name?.length > 10 ? g.name.slice(0, 10) + '…' : g.name,
    current: g.current_level ? { beginner: 1, intermediate: 2, advanced: 3 }[g.current_level] || 0 : 0,
    required: { beginner: 1, intermediate: 2, advanced: 3 }[g.required_level] || 1,
  }))

  return (
    <div className="page">
      <h1 style={{ fontWeight: 800, fontSize: '28px', marginBottom: '4px' }}>Skill Gap Analysis</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>Roadmap #{id}</p>

      {/* Coverage meter */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
          <span style={{ fontWeight: 600 }}>Role Readiness</span>
          <span style={{ color: coverage > 60 ? 'var(--green)' : 'var(--yellow)', fontWeight: 700 }}>
            {coverage}%
          </span>
        </div>
        <div style={{ background: 'var(--bg-secondary)', borderRadius: '999px', height: '10px', overflow: 'hidden' }}>
          <div style={{
            width:        `${coverage}%`,
            height:       '100%',
            background:   coverage > 60 ? 'var(--green)' : coverage > 30 ? 'var(--yellow)' : 'var(--red)',
            borderRadius: '999px',
            transition:   'width 0.8s ease',
          }} />
        </div>
        <div style={{ display: 'flex', gap: '24px', marginTop: '12px', fontSize: '13px' }}>
          <span style={{ color: 'var(--green)' }}>✓ {gap.satisfied_count} satisfied</span>
          <span style={{ color: 'var(--red)' }}>✗ {gap.missing_count} missing</span>
          <span style={{ color: 'var(--yellow)' }}>△ {gap.weak_count} weak</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        {/* Bar chart */}
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: '20px' }}>Gap Priority Scores</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={barData} layout="vertical">
              <XAxis type="number" stroke="var(--text-muted)" fontSize={11} />
              <YAxis type="category" dataKey="name" stroke="var(--text-muted)" fontSize={11} width={80} />
              <Tooltip
                contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px' }}
                labelStyle={{ color: 'var(--text-primary)' }}
              />
              <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                {barData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Radar chart */}
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: '20px' }}>Skill Level Radar</h3>
          <ResponsiveContainer width="100%" height={220}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis dataKey="skill" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <Radar name="Required" dataKey="required" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.15} />
              <Radar name="Current"  dataKey="current"  stroke="var(--green)"  fill="var(--green)"  fillOpacity={0.15} />
            </RadarChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', fontSize: '12px', marginTop: '8px' }}>
            <span style={{ color: 'var(--accent)' }}>● Required</span>
            <span style={{ color: 'var(--green)'  }}>● Current</span>
          </div>
        </div>
      </div>

      {/* Gaps table */}
      <div className="card">
        <h3 style={{ fontWeight: 700, marginBottom: '16px' }}>All Skill Gaps</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {gaps.map((g, i) => (
            <div key={i} style={{
              display:       'flex', alignItems: 'center', justifyContent: 'space-between',
              padding:       '10px 14px', background: 'var(--bg-secondary)',
              borderRadius:  'var(--radius-sm)', flexWrap: 'wrap', gap: '8px',
            }}>
              <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{g.name}</span>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span className={`badge ${g.status === 'MISSING' ? 'badge-red' : 'badge-yellow'}`}>
                  {g.status}
                </span>
                <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  score: <strong style={{ color: 'var(--text-primary)' }}>{g.gap_score}</strong>
                </span>
                <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  → <strong style={{ color: 'var(--accent)' }}>{g.required_level}</strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}