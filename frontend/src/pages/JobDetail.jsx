import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { getJob, getJobCandidates } from '../api/client'

const LEVEL_COLOR = {
  beginner:     'var(--green)',
  intermediate: 'var(--yellow)',
  advanced:     'var(--accent)',
}

export default function JobDetail() {
  const { id }    = useParams()
  const navigate  = useNavigate()
  const [job,        setJob]        = useState(null)
  const [candidates, setCandidates] = useState([])
  const [loading,    setLoading]    = useState(true)
  const [tab,        setTab]        = useState('overview')

  useEffect(() => {
    Promise.all([getJob(id), getJobCandidates(id)])
      .then(([j, c]) => { setJob(j.data); setCandidates(c.data.candidates || []) })
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="page" style={{ color: 'var(--text-muted)' }}>Loading...</div>
  if (!job)    return <div className="page"><p className="error-msg">Job not found</p></div>

  const skills    = job.required_skills?.skills || []
  const avgCov    = candidates.length
    ? Math.round(candidates.reduce((s, c) => s + c.coverage_score, 0) / candidates.length * 100)
    : 0

  const tabStyle = (t) => ({
    padding:      '8px 20px',
    borderRadius: 'var(--radius-sm)',
    background:   tab === t ? 'var(--accent)' : 'transparent',
    color:        tab === t ? '#fff' : 'var(--text-secondary)',
    border:       tab === t ? 'none' : '1px solid var(--border)',
    fontWeight:   tab === t ? 600 : 400,
    fontSize:     '14px',
    cursor:       'pointer',
  })

  return (
    <div className="page">
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Job #{id}
            </p>
            <h1 style={{ fontWeight: 800, fontSize: '32px', marginBottom: '8px' }}>{job.job_title}</h1>
            {job.job_description && (
              <p style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>{job.job_description}</p>
            )}
          </div>
          <Link to="/analyze">
            <button className="btn-primary">+ Add Candidate</button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '16px', marginBottom: '28px' }}>
        {[
          { label: 'Required Skills', value: skills.length,        color: 'var(--accent)'       },
          { label: 'Candidates',      value: candidates.length,     color: 'var(--text-primary)' },
          { label: 'Avg Readiness',   value: `${avgCov}%`,          color: avgCov > 60 ? 'var(--green)' : 'var(--yellow)' },
          { label: 'Critical Skills', value: skills.filter(s => (s.weight || 0) >= 0.8).length, color: 'var(--red)' },
        ].map(s => (
          <div key={s.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '26px', fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
        {['overview', 'skills', 'candidates'].map(t => (
          <button key={t} style={tabStyle(t)} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {tab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          <div className="card">
            <h3 style={{ fontWeight: 700, marginBottom: '16px' }}>Top Required Skills</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {skills.slice(0, 6).map((s, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '14px', textTransform: 'capitalize', fontWeight: 500 }}>{s.name}</span>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span style={{ fontSize: '12px', color: LEVEL_COLOR[s.level] }}>{s.level}</span>
                    {s.weight && (
                      <div style={{ width: '60px', height: '6px', background: 'var(--bg-secondary)', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ width: `${s.weight * 100}%`, height: '100%', background: s.weight >= 0.8 ? 'var(--red)' : s.weight >= 0.5 ? 'var(--yellow)' : 'var(--green)', borderRadius: '999px' }} />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontWeight: 700, marginBottom: '16px' }}>Candidate Readiness</h3>
            {candidates.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No candidates yet</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {candidates.map((c, i) => (
                  <div key={i}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 500 }}>{c.user_name}</span>
                      <span style={{ fontSize: '13px', color: 'var(--accent)' }}>{Math.round(c.coverage_score * 100)}%</span>
                    </div>
                    <div style={{ height: '6px', background: 'var(--bg-secondary)', borderRadius: '999px' }}>
                      <div style={{ width: `${c.coverage_score * 100}%`, height: '100%', background: c.coverage_score > 0.6 ? 'var(--green)' : 'var(--yellow)', borderRadius: '999px' }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Skills tab */}
      {tab === 'skills' && (
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: '20px' }}>All Required Skills ({skills.length})</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '10px' }}>
            {skills.map((s, i) => (
              <div key={i} style={{
                padding: '12px 16px', background: 'var(--bg-secondary)',
                borderRadius: 'var(--radius-md)', border: '1px solid var(--border)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '14px', textTransform: 'capitalize', marginBottom: '3px' }}>{s.name}</div>
                  <div style={{ fontSize: '12px', color: LEVEL_COLOR[s.level] }}>{s.level}</div>
                </div>
                {s.weight && (
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '3px' }}>importance</div>
                    <div style={{
                      fontSize: '13px', fontWeight: 700,
                      color: s.weight >= 0.8 ? 'var(--red)' : s.weight >= 0.5 ? 'var(--yellow)' : 'var(--green)',
                    }}>
                      {Math.round(s.weight * 100)}%
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Candidates tab */}
      {tab === 'candidates' && (
        <div className="card">
          <h3 style={{ fontWeight: 700, marginBottom: '20px' }}>All Candidates ({candidates.length})</h3>
          {candidates.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-muted)' }}>
              No candidates yet. <Link to="/analyze">Add one →</Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {candidates.map((c, i) => (
                <div key={i} style={{
                  padding: '16px', background: 'var(--bg-secondary)',
                  borderRadius: 'var(--radius-md)', border: '1px solid var(--border)',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px',
                }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '15px', marginBottom: '4px' }}>{c.user_name}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{c.user_email}</div>
                    {c.summary && (
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '6px', maxWidth: '480px' }}>
                        {c.summary.slice(0, 120)}...
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '20px', fontWeight: 800, color: c.coverage_score > 0.6 ? 'var(--green)' : 'var(--yellow)' }}>
                        {Math.round(c.coverage_score * 100)}%
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>ready</div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--red)' }}>{c.missing_count}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>missing</div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--accent)' }}>{c.estimated_weeks}w</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>est.</div>
                    </div>
                    <button onClick={() => navigate(`/roadmap/${c.roadmap_id}/full`)}
                      className="btn-primary" style={{ padding: '7px 14px', fontSize: '13px' }}>
                      Full Analysis →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}