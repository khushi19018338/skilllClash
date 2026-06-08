import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getUser, getUserRoadmaps } from '../api/client'
import { getAuth } from '../auth/auth'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts'

export default function EmployeeProfile() {
  const { id }   = useParams()
  const navigate = useNavigate()
  const auth     = getAuth()
  const [user,     setUser]     = useState(null)
  const [roadmaps, setRoadmaps] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState('')

  useEffect(() => {
    Promise.all([getUser(id), getUserRoadmaps(id)])
      .then(([u, r]) => {
        // company can only see their own employees
        if (u.data.company_id !== auth.id) {
          setError('This employee does not belong to your company')
          return
        }
        setUser(u.data)
        setRoadmaps(r.data)
      })
      .catch(() => setError('User not found'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="page" style={{ color: 'var(--text-muted)' }}>Loading...</div>
  if (error)   return (
    <div className="page" style={{ textAlign: 'center', paddingTop: '60px' }}>
      <div style={{ fontSize: '40px', marginBottom: '12px' }}>🔒</div>
      <p className="error-msg" style={{ fontSize: '16px' }}>{error}</p>
      <button onClick={() => navigate(-1)} className="btn-ghost" style={{ marginTop: '16px' }}>← Go Back</button>
    </div>
  )

  const latestRoadmap  = roadmaps[roadmaps.length - 1]
  const avgCoverage    = roadmaps.length
    ? Math.round(roadmaps.reduce((s, r) => s + (r.gap_analysis?.coverage_score || 0), 0) / roadmaps.length * 100)
    : 0
  const latestCoverage = latestRoadmap ? Math.round((latestRoadmap.gap_analysis?.coverage_score || 0) * 100) : 0
  const initials       = user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

  // radar from latest roadmap
  const radarData = latestRoadmap
    ? [
        ...(latestRoadmap.gap_analysis?.gaps || []).slice(0, 5).map(g => ({
          skill:    g.name?.slice(0, 10),
          current:  g.current_level ? { beginner: 1, intermediate: 2, advanced: 3 }[g.current_level] || 0 : 0,
          required: { beginner: 1, intermediate: 2, advanced: 3 }[g.required_level] || 1,
        })),
        ...(latestRoadmap.gap_analysis?.satisfied || []).slice(0, 3).map(s => ({
          skill:    s.name?.slice(0, 10),
          current:  { beginner: 1, intermediate: 2, advanced: 3 }[s.required_level] || 1,
          required: { beginner: 1, intermediate: 2, advanced: 3 }[s.required_level] || 1,
        })),
      ]
    : []

  return (
    <div className="page">

      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '14px', cursor: 'pointer', marginBottom: '16px', padding: 0 }}>
          ← Back
        </button>
        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)', padding: '28px',
          display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap',
          position: 'relative', overflow: 'hidden',
        }}>
          <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '160px', height: '160px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(108,99,255,0.1) 0%, transparent 70%)', pointerEvents: 'none' }} />

          <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'var(--accent-dim)', border: '3px solid var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '22px', color: 'var(--accent)', flexShrink: 0 }}>
            {initials}
          </div>

          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
              <h1 style={{ fontWeight: 800, fontSize: '24px' }}>{user.name}</h1>
              <span className="badge badge-green">Employee</span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{user.email}</p>
          </div>

          {/* Readiness ring */}
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: '80px', height: '80px', borderRadius: '50%',
              background: `conic-gradient(${latestCoverage > 60 ? '#22c55e' : '#eab308'} ${latestCoverage * 3.6}deg, var(--bg-secondary) 0deg)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 6px',
            }}>
              <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'var(--bg-card)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: '16px', fontWeight: 800, color: latestCoverage > 60 ? 'var(--green)' : 'var(--yellow)' }}>
                  {latestCoverage}%
                </span>
              </div>
            </div>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Latest Readiness</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '14px', marginBottom: '28px' }}>
        {[
          { label: 'Roadmaps',     value: roadmaps.length,   color: 'var(--accent)'  },
          { label: 'Avg Readiness', value: `${avgCoverage}%`, color: avgCoverage > 60 ? 'var(--green)' : 'var(--yellow)' },
          { label: 'Total Gaps',   value: latestRoadmap?.gap_analysis?.missing_count + latestRoadmap?.gap_analysis?.weak_count || 0, color: 'var(--red)' },
          { label: 'Satisfied',    value: latestRoadmap?.gap_analysis?.satisfied_count || 0, color: 'var(--green)' },
          { label: 'Est. Weeks',   value: `${latestRoadmap?.roadmap?.estimated_weeks || 0}w`, color: 'var(--text-primary)' },
        ].map(s => (
          <div key={s.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '22px', fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>

        {/* Radar */}
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: '4px' }}>Skill Coverage</h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>Latest roadmap</p>
          {radarData.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>No roadmap data</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="var(--border)" />
                  <PolarAngleAxis dataKey="skill" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                  <Radar name="Required" dataKey="required" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.15} />
                  <Radar name="Current"  dataKey="current"  stroke="#22c55e"        fill="#22c55e"        fillOpacity={0.2}  />
                </RadarChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', fontSize: '12px', marginTop: '8px' }}>
                <span style={{ color: 'var(--accent)' }}>● Required</span>
                <span style={{ color: '#22c55e' }}>● Current</span>
              </div>
            </>
          )}
        </div>

        {/* AI Summary */}
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: '16px' }}>AI Assessment</h3>
          {latestRoadmap?.summary ? (
            <p style={{ fontSize: '14px', lineHeight: 1.8, color: 'var(--text-secondary)' }}>
              {latestRoadmap.summary}
            </p>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No roadmap generated yet</p>
          )}
        </div>
      </div>

      {/* Roadmaps for this company's jobs only */}
      <div className="card">
        <h3 style={{ fontWeight: 700, marginBottom: '16px' }}>Roadmaps for Your Jobs</h3>
        {roadmaps.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No roadmaps generated yet</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {roadmaps.map((r, i) => {
              const cov     = Math.round((r.gap_analysis?.coverage_score || 0) * 100)
              const missing = r.gap_analysis?.missing_count || 0
              const weak    = r.gap_analysis?.weak_count    || 0
              const weeks   = r.roadmap?.estimated_weeks    || 0
              return (
                <div key={r.id} style={{
                  padding: '14px 16px', background: 'var(--bg-secondary)',
                  borderRadius: 'var(--radius-md)', border: '1px solid var(--border)',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontWeight: 600 }}>
                      Roadmap #{r.id}
                      {i === roadmaps.length - 1 && <span className="badge badge-accent" style={{ marginLeft: '8px', fontSize: '10px' }}>Latest</span>}
                    </span>
                    <span style={{ fontWeight: 700, color: cov > 60 ? 'var(--green)' : 'var(--yellow)' }}>{cov}%</span>
                  </div>
                  <div style={{ height: '6px', background: 'var(--bg-card)', borderRadius: '999px', marginBottom: '10px', overflow: 'hidden' }}>
                    <div style={{ width: `${cov}%`, height: '100%', background: cov > 60 ? 'var(--green)' : 'var(--yellow)', borderRadius: '999px' }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '16px', fontSize: '13px' }}>
                      <span style={{ color: 'var(--red)' }}>{missing} missing</span>
                      <span style={{ color: 'var(--yellow)' }}>{weak} weak</span>
                      <span style={{ color: 'var(--text-muted)' }}>{weeks}w est.</span>
                    </div>
                    <button onClick={() => navigate(`/roadmap/${r.id}/full`)}
                      className="btn-primary" style={{ padding: '5px 12px', fontSize: '12px' }}>
                      Full Analysis →
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}