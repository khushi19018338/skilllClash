import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getRoadmap } from '../api/client'

const LEVEL_COLOR = {
  beginner:     'var(--green)',
  intermediate: 'var(--yellow)',
  advanced:     'var(--accent)',
}

const STATUS_BADGE = {
  MISSING: { label: 'Missing',  cls: 'badge-red'    },
  WEAK:    { label: 'Weak',     cls: 'badge-yellow'  },
}

export default function RoadmapView() {
  const { id }    = useParams()
  const navigate  = useNavigate()
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')

  useEffect(() => {
    getRoadmap(id)
      .then(r => setData(r.data))
      .catch(() => setError('Could not load roadmap'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="page" style={{ color: 'var(--text-muted)' }}>Loading roadmap...</div>
  if (error)   return <div className="page"><p className="error-msg">{error}</p></div>

  const steps    = data.roadmap?.steps || []
  const weeks    = data.roadmap?.estimated_weeks || 0
  const gap      = data.gap_analysis || {}
  const coverage = Math.round((gap.coverage_score || 0) * 100)

  return (
    <div className="page">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontWeight: 800, fontSize: '28px', marginBottom: '4px' }}>Your Learning Roadmap</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Roadmap #{id} · {steps.length} skills to learn</p>
        </div>
        <button className="btn-ghost" onClick={() => navigate(`/gap/${id}`)}>
          View Gap Analysis →
        </button>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        {[
          { label: 'Ready Now',     value: `${coverage}%`,         color: coverage > 60 ? 'var(--green)' : 'var(--yellow)' },
          { label: 'Skills to Learn', value: gap.missing_count + gap.weak_count || 0, color: 'var(--accent)' },
          { label: 'Est. Weeks',    value: weeks,                   color: 'var(--text-primary)' },
          { label: 'Satisfied',     value: gap.satisfied_count || 0, color: 'var(--green)' },
        ].map(s => (
          <div key={s.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '28px', fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Summary */}
      {data.summary && (
        <div className="card" style={{ marginBottom: '32px', borderColor: 'var(--accent)', background: 'var(--accent-dim)' }}>
          <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--accent)', marginBottom: '8px' }}>
            🤖 AI Summary
          </div>
          <p style={{ lineHeight: 1.7, color: 'var(--text-primary)' }}>{data.summary}</p>
        </div>
      )}

      {/* Steps */}
      <h2 style={{ fontWeight: 700, marginBottom: '20px' }}>Learning Steps</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {steps.map((step, i) => (
          <div key={i} className="card" style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
            {/* Order bubble */}
            <div style={{
              width: '36px', height: '36px', borderRadius: '50%',
              background: 'var(--accent-dim)', border: '2px solid var(--accent)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 800, color: 'var(--accent)', flexShrink: 0, fontSize: '14px',
            }}>
              {step.order}
            </div>

            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
                <span style={{ fontWeight: 700, fontSize: '16px', textTransform: 'capitalize' }}>
                  {step.skill}
                </span>
                <span className={`badge ${STATUS_BADGE[step.status]?.cls}`}>
                  {STATUS_BADGE[step.status]?.label}
                </span>
                <span className="badge badge-accent">
                  {step.estimated_weeks}w
                </span>
              </div>

              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>
                {step.action}
              </p>

              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '13px' }}>
                {step.current_level && (
                  <span style={{ color: 'var(--text-muted)' }}>
                    From: <span style={{ color: LEVEL_COLOR[step.current_level] }}>{step.current_level}</span>
                  </span>
                )}
                <span style={{ color: 'var(--text-muted)' }}>
                  Target: <span style={{ color: LEVEL_COLOR[step.target_level] }}>{step.target_level}</span>
                </span>
                <span style={{ color: 'var(--text-muted)' }}>
                  Priority score: <span style={{ color: 'var(--text-primary)' }}>{step.gap_score}</span>
                </span>
              </div>

              {step.reason && (
                <div style={{
                  marginTop: '10px', padding: '8px 12px',
                  background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)',
                  fontSize: '13px', color: 'var(--text-secondary)',
                  borderLeft: '3px solid var(--accent)',
                }}>
                  💡 {step.reason}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}