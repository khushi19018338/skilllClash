import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, Cell, LineChart, Line,
} from 'recharts'
import { getUser, getUserResumes, getUserRoadmaps, uploadResume, getUserInvites, respondInvite } from '../api/client'

const LEVEL_COLOR = { beginner: '#22c55e', intermediate: '#eab308', advanced: '#6c63ff' }
const tooltipStyle = {
  contentStyle: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px' },
  labelStyle:   { color: 'var(--text-primary)' },
}

export default function EmployeeDashboard() {
  const { id }   = useParams()
  const navigate = useNavigate()
  const [user,     setUser]     = useState(null)
  const [resumes,  setResumes]  = useState([])
  const [roadmaps, setRoadmaps] = useState([])
  const [file,     setFile]     = useState(null)
  const [uploading, setUploading] = useState(false)
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(true)
  const [tab,      setTab]      = useState('overview')
const [invites,  setInvites]  = useState([])
const handleInviteResponse = async (inviteId, action) => {
  try {
    await respondInvite(inviteId, action)
    // refresh invites + user
    const [invRes, userRes] = await Promise.all([getUserInvites(id), getUser(id)])
    setInvites(invRes.data)
    setUser(userRes.data)
  } catch (e) {
    alert(e.response?.data?.detail || 'Failed to respond')
  }
}
// add to the Promise.all
Promise.all([getUser(id), getUserResumes(id), getUserRoadmaps(id), getUserInvites(id)])
  .then(([u, r, ro, inv]) => {
    setUser(u.data)
    setResumes(r.data)
    setRoadmaps(ro.data)
    setInvites(inv.data)
  })
  .finally(() => setLoading(false))
  useEffect(() => {
    Promise.all([getUser(id), getUserResumes(id), getUserRoadmaps(id)])
      .then(([u, r, ro]) => {
        setUser(u.data)
        setResumes(r.data)
        setRoadmaps(ro.data)
      })
      .finally(() => setLoading(false))
  }, [id])

  const handleUpload = async () => {
    if (!file) return setError('Select a file first')
    setUploading(true); setError('')
    try {
      const fd = new FormData()
      fd.append('user_id', id)
      fd.append('file', file)
      const { uploadResume: upload } = await import('../api/client')
      const res = await upload(fd)
      setResumes([res.data, ...resumes])
      setFile(null)
    } catch (e) {
      setError(e.response?.data?.detail || 'Upload failed')
    } finally { setUploading(false) }
  }

  if (loading) return (
    <div className="page" style={{ color: 'var(--text-muted)', textAlign: 'center', paddingTop: '80px' }}>
      <div style={{ fontSize: '32px', marginBottom: '12px' }}>⚡</div>
      Loading your profile...
    </div>
  )
  if (!user) return <div className="page"><p className="error-msg">User not found</p></div>

  // compute stats
  const latestRoadmap  = roadmaps[roadmaps.length - 1]
  const bestRoadmap    = roadmaps.reduce((best, r) => {
    const cov = r.gap_analysis?.coverage_score || 0
    return cov > (best?.gap_analysis?.coverage_score || 0) ? r : best
  }, null)
  const avgCoverage    = roadmaps.length
    ? Math.round(roadmaps.reduce((s, r) => s + (r.gap_analysis?.coverage_score || 0), 0) / roadmaps.length * 100)
    : 0
  const totalWeeks     = roadmaps.reduce((s, r) => s + (r.roadmap?.estimated_weeks || 0), 0)
  const latestCoverage = latestRoadmap ? Math.round((latestRoadmap.gap_analysis?.coverage_score || 0) * 100) : 0

  // skill frequency from all resumes
  const skillMap = {}
  resumes.forEach(r => {
    (r.extracted_skills?.skills || []).forEach(s => {
      skillMap[s.name] = s.level
    })
  })
  const allSkills = Object.entries(skillMap).map(([name, level]) => ({ name, level }))

  // progress over time chart
  const progressData = roadmaps.map((r, i) => ({
    name:     `R${i + 1}`,
    readiness: Math.round((r.gap_analysis?.coverage_score || 0) * 100),
    gaps:      r.gap_analysis?.missing_count + r.gap_analysis?.weak_count || 0,
  }))

  // skill level breakdown
  const levelCounts = { beginner: 0, intermediate: 0, advanced: 0 }
  allSkills.forEach(s => { if (levelCounts[s.level] !== undefined) levelCounts[s.level]++ })
  const levelBar = Object.entries(levelCounts).map(([level, count]) => ({ level, count, fill: LEVEL_COLOR[level] }))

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

  const tabStyle = (t) => ({
    padding:      '8px 18px',
    borderRadius: 'var(--radius-sm)',
    background:   tab === t ? 'var(--accent)' : 'transparent',
    color:        tab === t ? '#fff' : 'var(--text-secondary)',
    border:       tab === t ? 'none' : '1px solid var(--border)',
    fontWeight:   tab === t ? 600 : 400,
    fontSize:     '14px',
    cursor:       'pointer',
  })

  const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div className="page">

      {/* ── Hero header ── */}
      <div style={{
        background:    'linear-gradient(135deg, var(--bg-card) 0%, var(--bg-secondary) 100%)',
        border:        '1px solid var(--border)',
        borderRadius:  'var(--radius-lg)',
        padding:       '32px',
        marginBottom:  '28px',
        position:      'relative',
        overflow:      'hidden',
      }}>
        {/* bg glow */}
        <div style={{
          position: 'absolute', top: '-40px', right: '-40px',
          width: '200px', height: '200px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(108,99,255,0.12) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px' }}>
          <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
            {/* Avatar */}
            <div style={{
              width: '72px', height: '72px', borderRadius: '50%',
              background: 'var(--accent-dim)', border: '3px solid var(--accent)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 800, fontSize: '24px', color: 'var(--accent)', flexShrink: 0,
            }}>
              {initials}
            </div>
            <div>
              <h1 style={{ fontWeight: 800, fontSize: '26px', marginBottom: '4px' }}>{user.name}</h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>{user.email}</p>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {user.company_id && (
                  <Link to={`/company/${user.company_id}`}>
                    <span className="badge badge-accent">🏢 View Company</span>
                  </Link>
                )}
                <span className="badge badge-green">✓ Active</span>
                <span className="badge" style={{ background: 'var(--bg-hover)', color: 'var(--text-secondary)' }}>
                  ID #{user.id}
                </span>
              </div>
            </div>
          </div>

          {/* Readiness meter */}
          <div style={{ textAlign: 'center', minWidth: '120px' }}>
            <div style={{
              width: '90px', height: '90px', borderRadius: '50%',
              background: `conic-gradient(${latestCoverage > 60 ? '#22c55e' : '#eab308'} ${latestCoverage * 3.6}deg, var(--bg-secondary) 0deg)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 8px',
              position: 'relative',
            }}>
              <div style={{
                width: '70px', height: '70px', borderRadius: '50%',
                background: 'var(--bg-card)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexDirection: 'column',
              }}>
                <span style={{ fontSize: '18px', fontWeight: 800, color: latestCoverage > 60 ? 'var(--green)' : 'var(--yellow)', lineHeight: 1 }}>
                  {latestCoverage}%
                </span>
              </div>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Latest Readiness</p>
          </div>
        </div>
      </div>

      {/* ── Stats row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '16px', marginBottom: '28px' }}>
        {[
          { label: 'Resumes',       value: resumes.length,                                      color: 'var(--accent)'       },
          { label: 'Roadmaps',      value: roadmaps.length,                                     color: 'var(--text-primary)' },
          { label: 'Avg Readiness', value: `${avgCoverage}%`,                                   color: avgCoverage > 60 ? 'var(--green)' : 'var(--yellow)' },
          { label: 'Skills Found',  value: allSkills.length,                                    color: 'var(--accent)'       },
          { label: 'Total Weeks',   value: `${totalWeeks}w`,                                    color: 'var(--text-primary)' },
          { label: 'Best Score',    value: bestRoadmap ? `${Math.round((bestRoadmap.gap_analysis?.coverage_score || 0) * 100)}%` : '—', color: 'var(--green)' },
        ].map(s => (
          <div key={s.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '24px', fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>{s.label}</div>
          </div>
        ))}
      </div>


{/* Invite notifications */}
{invites.filter(i => i.status === 'pending').length > 0 && (
  <div style={{ marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
    {invites.filter(i => i.status === 'pending').map(inv => (
      <div key={inv.id} style={{
        padding:      '16px 20px',
        background:   'var(--yellow-dim)',
        border:       '1px solid var(--yellow)',
        borderRadius: 'var(--radius-md)',
        display:      'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '20px' }}>🏢</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '2px' }}>
              Company Invite from <span style={{ color: 'var(--yellow)' }}>{inv.company_name}</span>
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              You've been invited to join this company. Accept to unlock their job roles and onboarding.
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => handleInviteResponse(inv.id, 'accept')}
            className="btn-primary" style={{ padding: '7px 16px', fontSize: '13px' }}>
            ✓ Accept
          </button>
          <button
            onClick={() => handleInviteResponse(inv.id, 'decline')}
            style={{ background: 'var(--red-dim)', color: 'var(--red)', border: 'none', borderRadius: 'var(--radius-sm)', padding: '7px 14px', fontSize: '13px', cursor: 'pointer' }}>
            ✕ Decline
          </button>
        </div>
      </div>
    ))}
  </div>
)}

      {/* ── Tabs ── */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
        {['overview', 'roadmaps', 'skills', 'resume', 'progress'].map(t => (
          <button key={t} style={tabStyle(t)} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* ── Overview tab ── */}
      {tab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>

            {/* Radar chart */}
            <div className="card">
              <h3 style={{ fontWeight: 700, marginBottom: '4px' }}>Skill Coverage</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>Latest roadmap comparison</p>
              {radarData.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
                  Generate a roadmap to see chart
                </div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={220}>
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="var(--border)" />
                      <PolarAngleAxis dataKey="skill" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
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

            {/* Skill level breakdown */}
            <div className="card">
              <h3 style={{ fontWeight: 700, marginBottom: '4px' }}>Skill Level Breakdown</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>Across all your resumes</p>
              {allSkills.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>Upload a resume to see breakdown</div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={levelBar}>
                      <XAxis dataKey="level" stroke="var(--text-muted)" fontSize={12} />
                      <YAxis stroke="var(--text-muted)" fontSize={12} />
                      <Tooltip {...tooltipStyle} />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {levelBar.map((e, i) => <Cell key={i} fill={e.fill} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                  <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '12px', flexWrap: 'wrap' }}>
                    {levelBar.map(l => (
                      <div key={l.level} style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '20px', fontWeight: 800, color: l.fill }}>{l.count}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{l.level}</div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Latest roadmap quick view */}
          {latestRoadmap && (
            <div className="card" style={{ borderColor: 'var(--accent)', background: 'var(--accent-dim)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                <div>
                  <div style={{ fontSize: '13px', color: 'var(--accent)', fontWeight: 600, marginBottom: '4px' }}>Latest Roadmap</div>
                  <h3 style={{ fontWeight: 700, fontSize: '18px' }}>
                    {latestRoadmap.roadmap?.steps?.length || 0} skills to learn · {latestRoadmap.roadmap?.estimated_weeks || 0} weeks estimated
                  </h3>
                </div>
                <button onClick={() => navigate(`/roadmap/${latestRoadmap.id}/full`)}
                  className="btn-primary" style={{ padding: '8px 20px' }}>
                  Full Analysis →
                </button>
              </div>
              {latestRoadmap.summary && (
                <p style={{ fontSize: '14px', lineHeight: 1.7, color: 'var(--text-primary)' }}>
                  {latestRoadmap.summary}
                </p>
              )}
            </div>
          )}

          {/* Quick actions */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            {[
              { icon: '⚡', label: 'New Analysis',    desc: 'Upload resume + JD',       action: () => navigate('/analyze'),              primary: true  },
              { icon: '📄', label: 'Upload Resume',   desc: 'Add a new resume',         action: () => setTab('resume'),                  primary: false },
              { icon: '🗺️', label: 'View Roadmaps',   desc: 'See all your roadmaps',    action: () => setTab('roadmaps'),                primary: false },
              { icon: '🧠', label: 'View Skills',     desc: 'Your extracted skills',    action: () => setTab('skills'),                  primary: false },
            { icon: '🤖', label: 'AI Agent Plan', desc: 'Multi-agent learning plan', action: () => roadmaps.length > 0 ? navigate(`/agent/${roadmaps[roadmaps.length-1].id}`) : navigate('/analyze'), primary: true },

            ].map(a => (
              <button key={a.label} onClick={a.action} style={{
                background:   a.primary ? 'var(--accent)' : 'var(--bg-card)',
                border:       `1px solid ${a.primary ? 'transparent' : 'var(--border)'}`,
                borderRadius: 'var(--radius-md)',
                padding:      '16px',
                textAlign:    'left',
                cursor:       'pointer',
                transition:   'all 0.2s',
              }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = a.primary ? 'transparent' : 'var(--border)'}
              >
                <div style={{ fontSize: '22px', marginBottom: '8px' }}>{a.icon}</div>
                <div style={{ fontWeight: 700, fontSize: '14px', color: a.primary ? '#fff' : 'var(--text-primary)', marginBottom: '2px' }}>{a.label}</div>
                <div style={{ fontSize: '12px', color: a.primary ? 'rgba(255,255,255,0.7)' : 'var(--text-muted)' }}>{a.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Roadmaps tab ── */}
      {tab === 'roadmaps' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontWeight: 700 }}>All Roadmaps ({roadmaps.length})</h2>
            <button onClick={() => navigate('/analyze')} className="btn-primary" style={{ padding: '8px 18px' }}>
              + New Analysis
            </button>
          </div>

          {roadmaps.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '40px', marginBottom: '12px' }}>🗺️</div>
              No roadmaps yet. <Link to="/analyze" style={{ color: 'var(--accent)' }}>Generate your first →</Link>
            </div>
          ) : (
            roadmaps.map((r, i) => {
              const cov     = Math.round((r.gap_analysis?.coverage_score || 0) * 100)
              const steps   = r.roadmap?.steps?.length || 0
              const weeks   = r.roadmap?.estimated_weeks || 0
              const missing = r.gap_analysis?.missing_count || 0
              const weak    = r.gap_analysis?.weak_count    || 0
              const sat     = r.gap_analysis?.satisfied_count || 0
              return (
                <div key={r.id} className="card" style={{ position: 'relative', overflow: 'hidden' }}>
                  {i === roadmaps.length - 1 && (
                    <div style={{ position: 'absolute', top: '12px', right: '12px' }}>
                      <span className="badge badge-accent" style={{ fontSize: '11px' }}>Latest</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ fontWeight: 700, fontSize: '17px', marginBottom: '4px' }}>Roadmap #{r.id}</h3>
                      {r.summary && (
                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '500px' }}>
                          {r.summary.slice(0, 100)}...
                        </p>
                      )}
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: 800, color: cov > 60 ? 'var(--green)' : 'var(--yellow)' }}>
                      {cov}%
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div style={{ background: 'var(--bg-secondary)', borderRadius: '999px', height: '8px', marginBottom: '16px', overflow: 'hidden' }}>
                    <div style={{ width: `${cov}%`, height: '100%', background: cov > 60 ? 'var(--green)' : cov > 30 ? 'var(--yellow)' : 'var(--red)', borderRadius: '999px', transition: 'width 0.8s ease' }} />
                  </div>

                  <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginBottom: '16px' }}>
                    {[
                      { label: 'Steps',   value: steps,   color: 'var(--accent)'  },
                      { label: 'Weeks',   value: `${weeks}w`, color: 'var(--text-primary)' },
                      { label: 'Missing', value: missing, color: 'var(--red)'     },
                      { label: 'Weak',    value: weak,    color: 'var(--yellow)'  },
                      { label: 'Satisfied', value: sat,   color: 'var(--green)'   },
                    ].map(s => (
                      <div key={s.label}>
                        <span style={{ fontSize: '16px', fontWeight: 700, color: s.color }}>{s.value}</span>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: '4px' }}>{s.label}</span>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => navigate(`/roadmap/${r.id}/full`)} className="btn-primary" style={{ padding: '7px 16px', fontSize: '13px' }}>
                      Full Analysis →
                    </button>
                    <button onClick={() => navigate(`/gap/${r.id}`)} className="btn-ghost" style={{ padding: '7px 16px', fontSize: '13px' }}>
                      Gap View
                    </button>
                    <button onClick={() => navigate(`/roadmap/${r.id}`)} className="btn-ghost" style={{ padding: '7px 16px', fontSize: '13px' }}>
                      Roadmap
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* ── Skills tab ── */}
      {tab === 'skills' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontWeight: 700 }}>Your Skills ({allSkills.length})</h2>
            <div style={{ display: 'flex', gap: '8px' }}>
              {['all', 'beginner', 'intermediate', 'advanced'].map(f => (
                <span key={f} className={`badge ${f === 'all' ? 'badge-accent' : ''}`}
                  style={{ cursor: 'pointer', padding: '5px 12px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '999px', fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                  {f}
                </span>
              ))}
            </div>
          </div>

          {allSkills.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '40px', marginBottom: '12px' }}>🧠</div>
              Upload a resume to see your skills
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '10px' }}>
              {allSkills.map((s, i) => (
                <div key={i} style={{
                  padding:      '14px 16px',
                  background:   'var(--bg-card)',
                  border:       '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  display:      'flex', justifyContent: 'space-between', alignItems: 'center',
                  transition:   'border-color 0.2s',
                }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = LEVEL_COLOR[s.level]}
                  onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '14px', textTransform: 'capitalize', marginBottom: '3px' }}>{s.name}</div>
                    {s.source && <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{s.source?.replace('_', ' ')}</div>}
                  </div>
                  <span style={{
                    fontSize: '11px', fontWeight: 700, padding: '3px 8px',
                    borderRadius: '999px', textTransform: 'capitalize',
                    background: `${LEVEL_COLOR[s.level]}22`,
                    color: LEVEL_COLOR[s.level],
                  }}>
                    {s.level}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Resume tab ── */}
      {tab === 'resume' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', alignItems: 'start' }}>
          {/* Upload */}
          <div className="card">
            <h3 style={{ fontWeight: 700, marginBottom: '16px' }}>Upload New Resume</h3>
            <div style={{
              border:       '2px dashed var(--border)',
              borderRadius: 'var(--radius-md)',
              padding:      '32px 24px',
              textAlign:    'center',
              cursor:       'pointer',
              borderColor:  file ? 'var(--accent)' : 'var(--border)',
              background:   file ? 'var(--accent-dim)' : 'transparent',
              transition:   'all 0.2s',
            }}
              onClick={() => document.getElementById('emp-file').click()}
              onDragOver={e => e.preventDefault()}
              onDrop={e => { e.preventDefault(); setFile(e.dataTransfer.files[0]) }}
            >
              <div style={{ fontSize: '36px', marginBottom: '10px' }}>📄</div>
              <p style={{ fontSize: '14px', color: file ? 'var(--accent)' : 'var(--text-secondary)', fontWeight: file ? 600 : 400 }}>
                {file ? file.name : 'Click or drag & drop PDF'}
              </p>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>PDF or DOCX, max 5MB</p>
            </div>
            <input id="emp-file" type="file" accept=".pdf,.docx"
              style={{ display: 'none' }}
              onChange={e => setFile(e.target.files[0])} />
            {error && <p className="error-msg">{error}</p>}
            <button className="btn-primary" style={{ width: '100%', padding: '11px', marginTop: '14px' }}
              onClick={handleUpload} disabled={uploading || !file}>
              {uploading ? 'Uploading & Extracting...' : 'Upload Resume'}
            </button>
          </div>

          {/* Resume history */}
          <div className="card">
            <h3 style={{ fontWeight: 700, marginBottom: '16px' }}>Upload History ({resumes.length})</h3>
            {resumes.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-muted)' }}>
                No resumes uploaded yet
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {resumes.map((r, i) => (
                  <div key={r.id} style={{
                    padding:      '12px 14px',
                    background:   'var(--bg-secondary)',
                    borderRadius: 'var(--radius-md)',
                    border:       '1px solid var(--border)',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontWeight: 600, fontSize: '14px' }}>
                        Resume #{r.id} {i === 0 && <span className="badge badge-accent" style={{ marginLeft: '6px', fontSize: '10px' }}>Latest</span>}
                      </span>
                      <span style={{ fontSize: '12px', color: 'var(--accent)', fontWeight: 700 }}>
                        {r.extracted_skills?.skills?.length || 0} skills
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {(r.extracted_skills?.skills || []).slice(0, 5).map((s, j) => (
                        <span key={j} style={{
                          fontSize: '11px', padding: '2px 8px', borderRadius: '999px',
                          background: `${LEVEL_COLOR[s.level]}22`, color: LEVEL_COLOR[s.level],
                          textTransform: 'capitalize',
                        }}>
                          {s.name}
                        </span>
                      ))}
                      {(r.extracted_skills?.skills?.length || 0) > 5 && (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          +{r.extracted_skills.skills.length - 5} more
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Progress tab ── */}
      {tab === 'progress' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="card">
            <h3 style={{ fontWeight: 700, marginBottom: '4px' }}>Readiness Over Time</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
              How your role readiness has changed across roadmaps
            </p>
            {progressData.length < 2 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
                Generate at least 2 roadmaps to see progress chart
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={progressData}>
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} domain={[0, 100]} />
                  <Tooltip {...tooltipStyle} formatter={(v, n) => [n === 'readiness' ? `${v}%` : v, n]} />
                  <Line type="monotone" dataKey="readiness" stroke="var(--accent)" strokeWidth={3} dot={{ fill: 'var(--accent)', r: 5 }} name="readiness" />
                  <Line type="monotone" dataKey="gaps"      stroke="#ef4444"       strokeWidth={2} dot={{ fill: '#ef4444', r: 4 }}      name="gaps"      strokeDasharray="4 4" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Roadmap timeline */}
          <div className="card">
            <h3 style={{ fontWeight: 700, marginBottom: '20px' }}>Roadmap Timeline</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
              {roadmaps.map((r, i) => {
                const cov = Math.round((r.gap_analysis?.coverage_score || 0) * 100)
                return (
                  <div key={r.id} style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                    {/* Timeline line */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                      <div style={{
                        width: '32px', height: '32px', borderRadius: '50%',
                        background: cov > 60 ? 'var(--green-dim)' : 'var(--accent-dim)',
                        border: `2px solid ${cov > 60 ? 'var(--green)' : 'var(--accent)'}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '12px', fontWeight: 700,
                        color: cov > 60 ? 'var(--green)' : 'var(--accent)',
                      }}>
                        {i + 1}
                      </div>
                      {i < roadmaps.length - 1 && (
                        <div style={{ width: '2px', height: '32px', background: 'var(--border)', margin: '4px 0' }} />
                      )}
                    </div>
                    {/* Content */}
                    <div style={{ flex: 1, paddingBottom: i < roadmaps.length - 1 ? '16px' : '0' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontWeight: 600, fontSize: '14px' }}>Roadmap #{r.id}</span>
                        <span style={{ fontSize: '14px', fontWeight: 700, color: cov > 60 ? 'var(--green)' : 'var(--yellow)' }}>{cov}%</span>
                      </div>
                      <div style={{ height: '4px', background: 'var(--bg-secondary)', borderRadius: '999px', marginBottom: '8px' }}>
                        <div style={{ width: `${cov}%`, height: '100%', background: cov > 60 ? 'var(--green)' : 'var(--yellow)', borderRadius: '999px' }} />
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={() => navigate(`/roadmap/${r.id}/full`)}
                          style={{ fontSize: '12px', padding: '4px 10px', background: 'var(--accent-dim)', color: 'var(--accent)', border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}>
                          View →
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}