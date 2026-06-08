import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getFullRoadmap, sendChatMessage } from '../api/client'
import { getAuth } from '../auth/auth'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
} from 'recharts'
import FloatingChat from '../components/FloatingChats'


const LEVEL_COLOR = { beginner: 'var(--green)', intermediate: 'var(--yellow)', advanced: 'var(--accent)' }
const STATUS_CLS  = { MISSING: 'badge-red', WEAK: 'badge-yellow' }

export default function FullAnalysis() {
  const { id }    = useParams()
  const navigate  = useNavigate()
  const auth      = getAuth()
  const chatEndRef = useRef(null)

  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab,     setTab]     = useState('roadmap')

  const [chatHistory, setChatHistory] = useState([])
  const [chatInput,   setChatInput]   = useState('')
  const [chatLoading, setChatLoading] = useState(false)

  useEffect(() => {
    getFullRoadmap(id).then(r => setData(r.data)).finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatHistory])

  const sendChat = async () => {
    if (!chatInput.trim() || chatLoading) return
    const msg = chatInput.trim()
    setChatInput('')
    setChatLoading(true)

    const optimistic = [...chatHistory, { role: 'user', content: msg }]
    setChatHistory(optimistic)

    try {
      const res = await sendChatMessage({
        roadmap_id: parseInt(id),
        message:    msg,
        history:    chatHistory,
      })
      setChatHistory(res.data.history)
    } catch {
      setChatHistory([...optimistic, { role: 'assistant', content: 'Sorry, something went wrong. Try again.' }])
    } finally { setChatLoading(false) }
  }

  if (loading) return <div className="page" style={{ color: 'var(--text-muted)' }}>Loading full analysis...</div>
  if (!data)   return <div className="page"><p className="error-msg">Not found</p></div>

  const gaps      = data.gap_analysis?.gaps      || []
  const satisfied = data.gap_analysis?.satisfied || []
  const steps     = data.roadmap?.steps          || []
  const coverage  = Math.round((data.gap_analysis?.coverage_score || 0) * 100)
  const weeks     = data.roadmap?.estimated_weeks || 0

  const barData = gaps.map(g => ({
    name:  g.name.length > 12 ? g.name.slice(0, 12) + '…' : g.name,
    score: g.gap_score,
    fill:  g.status === 'MISSING' ? '#ef4444' : '#eab308',
  }))

  const radarData = [...gaps.slice(0, 5), ...satisfied.slice(0, 3)].map(g => ({
    skill:    g.name?.length > 10 ? g.name.slice(0, 10) + '…' : g.name,
    current:  g.current_level ? { beginner: 1, intermediate: 2, advanced: 3 }[g.current_level] || 0 : 0,
    required: { beginner: 1, intermediate: 2, advanced: 3 }[g.required_level] || 1,
  }))

  const tooltipStyle = {
    contentStyle: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px' },
    labelStyle:   { color: 'var(--text-primary)' },
  }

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

  return (
    <div className="page">
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '6px' }}>
          Full Analysis · Roadmap #{id}
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontWeight: 800, fontSize: '28px', marginBottom: '4px' }}>{data.job?.title}</h1>
            <p style={{ color: 'var(--text-secondary)' }}>
              Candidate: <strong style={{ color: 'var(--text-primary)' }}>{data.user?.name}</strong>
              <span style={{ color: 'var(--text-muted)', marginLeft: '8px' }}>{data.user?.email}</span>
            </p>
          </div>
          <button onClick={() => navigate(`/agent/${id}`)} className="btn-primary" style={{ padding: '8px 20px' }}>
  🤖 AI Agent Plan
</button>
          <button className="btn-ghost" onClick={() => navigate(-1)}>← Back</button>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '16px', marginBottom: '28px' }}>
        {[
          { label: 'Readiness',    value: `${coverage}%`,  color: coverage > 60 ? 'var(--green)' : 'var(--yellow)' },
          { label: 'Gaps',         value: gaps.length,      color: 'var(--red)'          },
          { label: 'Satisfied',    value: satisfied.length, color: 'var(--green)'         },
          { label: 'Est. Weeks',   value: weeks,            color: 'var(--accent)'        },
          { label: 'Missing',      value: data.gap_analysis?.missing_count  || 0, color: 'var(--red)'    },
          { label: 'Weak Skills',  value: data.gap_analysis?.weak_count     || 0, color: 'var(--yellow)' },
        ].map(s => (
          <div key={s.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '24px', fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Summary */}
      {data.summary && (
        <div className="card" style={{ marginBottom: '28px', borderColor: 'var(--accent)', background: 'var(--accent-dim)' }}>
          <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--accent)', marginBottom: '8px' }}>🤖 AI Summary</div>
          <p style={{ lineHeight: 1.7 }}>{data.summary}</p>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
        {['roadmap', 'gap analysis', 'charts', 'skills', 'ai chat'].map(t => (
          <button key={t} style={tabStyle(t)} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Roadmap tab */}
      {tab === 'roadmap' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {steps.map((step, i) => (
            <div key={i} className="card" style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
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
                  <span style={{ fontWeight: 700, fontSize: '16px', textTransform: 'capitalize' }}>{step.skill}</span>
                  <span className={`badge ${STATUS_CLS[step.status]}`}>{step.status}</span>
                  <span className="badge badge-accent">{step.estimated_weeks}w</span>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '8px' }}>{step.action}</p>
                <div style={{ display: 'flex', gap: '16px', fontSize: '13px', flexWrap: 'wrap' }}>
                  {step.current_level && (
                    <span style={{ color: 'var(--text-muted)' }}>
                      From: <span style={{ color: LEVEL_COLOR[step.current_level] }}>{step.current_level}</span>
                    </span>
                  )}
                  <span style={{ color: 'var(--text-muted)' }}>
                    Target: <span style={{ color: LEVEL_COLOR[step.target_level] }}>{step.target_level}</span>
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    Score: <span style={{ color: 'var(--text-primary)' }}>{step.gap_score}</span>
                  </span>
                </div>
                {step.reason && (
                  <div style={{ marginTop: '10px', padding: '8px 12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', fontSize: '13px', color: 'var(--text-secondary)', borderLeft: '3px solid var(--accent)' }}>
                    💡 {step.reason}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Gap analysis tab */}
      {tab === 'gap analysis' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div className="card" style={{ marginBottom: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span style={{ fontWeight: 600 }}>Role Readiness</span>
              <span style={{ color: coverage > 60 ? 'var(--green)' : 'var(--yellow)', fontWeight: 700 }}>{coverage}%</span>
            </div>
            <div style={{ background: 'var(--bg-secondary)', borderRadius: '999px', height: '10px', overflow: 'hidden' }}>
              <div style={{ width: `${coverage}%`, height: '100%', background: coverage > 60 ? 'var(--green)' : coverage > 30 ? 'var(--yellow)' : 'var(--red)', borderRadius: '999px' }} />
            </div>
          </div>

          <h3 style={{ fontWeight: 700, margin: '8px 0' }}>Skill Gaps ({gaps.length})</h3>
          {gaps.map((g, i) => (
            <div key={i} style={{
              padding: '12px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px',
            }}>
              <div>
                <span style={{ fontWeight: 600, textTransform: 'capitalize', fontSize: '15px' }}>{g.name}</span>
                {g.current_level && (
                  <span style={{ fontSize: '13px', color: 'var(--text-muted)', marginLeft: '8px' }}>
                    {g.current_level} → <span style={{ color: LEVEL_COLOR[g.required_level] }}>{g.required_level}</span>
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span className={`badge ${STATUS_CLS[g.status]}`}>{g.status}</span>
                <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  score: <strong style={{ color: 'var(--text-primary)' }}>{g.gap_score}</strong>
                </span>
              </div>
            </div>
          ))}

          <h3 style={{ fontWeight: 700, margin: '16px 0 8px' }}>Satisfied Skills ({satisfied.length})</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {satisfied.map((s, i) => (
              <span key={i} className="badge badge-green" style={{ fontSize: '13px', padding: '5px 12px', textTransform: 'capitalize' }}>
                ✓ {s.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Charts tab */}
      {tab === 'charts' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          <div className="card">
            <h3 style={{ fontWeight: 700, marginBottom: '20px' }}>Gap Priority Scores</h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={barData} layout="vertical">
                <XAxis type="number" stroke="var(--text-muted)" fontSize={11} />
                <YAxis type="category" dataKey="name" stroke="var(--text-muted)" fontSize={11} width={90} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                  {barData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <h3 style={{ fontWeight: 700, marginBottom: '20px' }}>Skill Level Radar</h3>
            <ResponsiveContainer width="100%" height={240}>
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
      )}

      {/* Skills tab */}
      {tab === 'skills' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          <div className="card">
            <h3 style={{ fontWeight: 700, marginBottom: '16px' }}>Resume Skills</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {(data.resume?.extracted_skills?.skills || []).map((s, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)' }}>
                  <span style={{ fontSize: '14px', textTransform: 'capitalize', fontWeight: 500 }}>{s.name}</span>
                  <span style={{ fontSize: '13px', color: LEVEL_COLOR[s.level] }}>{s.level}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <h3 style={{ fontWeight: 700, marginBottom: '16px' }}>Job Required Skills</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {(data.job?.required_skills?.skills || []).map((s, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)' }}>
                  <span style={{ fontSize: '14px', textTransform: 'capitalize', fontWeight: 500 }}>{s.name}</span>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span style={{ fontSize: '13px', color: LEVEL_COLOR[s.level] }}>{s.level}</span>
                    {s.weight && <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{Math.round(s.weight * 100)}%</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AI Chat tab */}
      {tab === 'ai chat' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '520px' }}>
          <div style={{ marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid var(--border)' }}>
            <h3 style={{ fontWeight: 700, marginBottom: '4px' }}>🤖 SkillForge AI Chat</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Ask anything about this candidate's skill profile and roadmap
            </p>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', paddingRight: '4px' }}>
            {chatHistory.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '40px' }}>
                <div style={{ fontSize: '32px', marginBottom: '8px' }}>💬</div>
                <p style={{ fontSize: '14px' }}>Ask me about this roadmap</p>
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '16px', flexWrap: 'wrap' }}>
                  {[
                    'What should I learn first?',
                    'How long will this take?',
                    'What are my strongest skills?',
                    'Which gap is most critical?',
                  ].map(q => (
                    <button key={q} onClick={() => setChatInput(q)}
                      style={{ padding: '6px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-secondary)', border: '1px solid var(--border)', color: 'var(--text-secondary)', fontSize: '13px', cursor: 'pointer' }}>
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {chatHistory.map((msg, i) => (
              <div key={i} style={{
                display:   'flex',
                justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              }}>
                <div style={{
                  maxWidth:     '75%',
                  padding:      '10px 14px',
                  borderRadius: msg.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                  background:   msg.role === 'user' ? 'var(--accent)' : 'var(--bg-secondary)',
                  color:        msg.role === 'user' ? '#fff' : 'var(--text-primary)',
                  fontSize:     '14px',
                  lineHeight:   1.6,
                  border:       msg.role === 'assistant' ? '1px solid var(--border)' : 'none',
                }}>
                  {msg.content}
                </div>
              </div>
            ))}

            {chatLoading && (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div style={{ padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: '14px 14px 14px 4px', border: '1px solid var(--border)', fontSize: '14px', color: 'var(--text-muted)' }}>
                  Thinking...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <div style={{ display: 'flex', gap: '8px', marginTop: '16px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
            <input
              placeholder="Ask about this roadmap..."
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendChat()}
              style={{ flex: 1 }}
            />
            <button className="btn-primary" onClick={sendChat} disabled={chatLoading}
              style={{ padding: '10px 20px', whiteSpace: 'nowrap' }}>
              Send →
            </button>
          </div>
        </div>
      )}
      <FloatingChat roadmapId={id} data={data} />

    </div>
  )
}