import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getAgentPlan, getCoursesForRoadmap, getRoadmap } from '../api/client'
import { PageSkeleton } from '../components/SkeletonLoader'
import { useToast } from '../components/Toast'

export default function AgentPlan() {
  const { id }    = useParams()
  const navigate  = useNavigate()
  const toast     = useToast()

  const [roadmap,    setRoadmap]    = useState(null)
  const [plan,       setPlan]       = useState(null)
  const [courses,    setCourses]    = useState(null)
  const [loading,    setLoading]    = useState(true)
  const [generating, setGenerating] = useState(false)
  const [tab,        setTab]        = useState('plan')

  useEffect(() => {
    getRoadmap(id)
      .then(r => setRoadmap(r.data))
      .finally(() => setLoading(false))
  }, [id])

 const runAgents = async () => {
  setGenerating(true)
  toast('Running AI agents... this may take 30-60 seconds', 'info')
  try {
    const [planRes, courseRes] = await Promise.all([
      getAgentPlan(id),
      getCoursesForRoadmap(id),
    ])
    setPlan(planRes.data.agent_plan)
    setCourses(courseRes.data.courses)   // ← this sets the courses state
    toast('Agent plan generated!', 'success')
    setTab('courses')                    // ← auto switch to courses tab
  } catch (e) {
    toast(e.response?.data?.detail || 'Agent pipeline failed', 'error')
  } finally { setGenerating(false) }
}
  if (loading) return <PageSkeleton />

  const tabStyle = (t) => ({
    padding: '8px 18px', borderRadius: 'var(--radius-sm)',
    background: tab === t ? 'var(--accent)' : 'transparent',
    color:      tab === t ? '#fff' : 'var(--text-secondary)',
    border:     tab === t ? 'none' : '1px solid var(--border)',
    fontWeight: tab === t ? 600 : 400,
    fontSize: '14px', cursor: 'pointer',
  })

  const gaps      = roadmap?.gap_analysis?.gaps      || []
  const coverage  = Math.round((roadmap?.gap_analysis?.coverage_score || 0) * 100)

  return (
    <div className="page">

      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '14px', cursor: 'pointer', marginBottom: '12px', padding: 0 }}>
          ← Back
        </button>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontWeight: 800, fontSize: '28px', marginBottom: '4px' }}>🤖 AI Learning Agent</h1>
            <p style={{ color: 'var(--text-secondary)' }}>
              Multi-agent system · Roadmap #{id} · {coverage}% ready
            </p>
          </div>
          {!plan && (
            <button onClick={runAgents} disabled={generating} className="btn-primary"
              style={{ padding: '12px 28px', fontSize: '15px', opacity: generating ? 0.7 : 1 }}>
              {generating ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⚙</span>
                  Agents Working...
                </span>
              ) : '⚡ Run AI Agents'}
            </button>
          )}
          {plan && (
            <button onClick={runAgents} disabled={generating} className="btn-ghost"
              style={{ padding: '10px 20px' }}>
              🔄 Regenerate
            </button>
          )}
        </div>
      </div>

      {/* Agent pipeline visual */}
      <div className="card" style={{ marginBottom: '28px' }}>
        <h3 style={{ fontWeight: 700, marginBottom: '16px', fontSize: '15px' }}>Agent Pipeline</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
          {[
            { icon: '🔍', name: 'Skill Analyst',      desc: 'Prioritizes your gaps',         status: plan ? 'done' : generating ? 'running' : 'idle' },
            { icon: '📚', name: 'Course Scout',        desc: 'Finds best resources',          status: plan ? 'done' : generating ? 'running' : 'idle' },
            { icon: '📅', name: 'Schedule Builder',    desc: 'Creates weekly plan',           status: plan ? 'done' : generating ? 'running' : 'idle' },
            { icon: '🎯', name: 'Career Coach',        desc: 'Personalized advice',           status: plan ? 'done' : generating ? 'running' : 'idle' },
          ].map((agent, i) => (
            <div key={agent.name} style={{
              padding:      '14px',
              borderRadius: 'var(--radius-md)',
              border:       `1px solid ${agent.status === 'done' ? 'var(--green)' : agent.status === 'running' ? 'var(--accent)' : 'var(--border)'}`,
              background:   agent.status === 'done' ? 'var(--green-dim)' : agent.status === 'running' ? 'var(--accent-dim)' : 'var(--bg-secondary)',
              transition:   'all 0.3s',
            }}>
              <div style={{ fontSize: '22px', marginBottom: '6px' }}>{agent.icon}</div>
              <div style={{ fontWeight: 700, fontSize: '13px', marginBottom: '2px' }}>{agent.name}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{agent.desc}</div>
              <div style={{ marginTop: '8px', fontSize: '11px', fontWeight: 600,
                color: agent.status === 'done' ? 'var(--green)' : agent.status === 'running' ? 'var(--accent)' : 'var(--text-muted)',
                textTransform: 'uppercase', letterSpacing: '0.5px',
              }}>
                {agent.status === 'done' ? '✓ Complete' : agent.status === 'running' ? '⚡ Working' : '○ Waiting'}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* No plan yet */}
      {!plan && !generating && (
        <div className="card" style={{ textAlign: 'center', padding: '60px 24px' }}>
          <div style={{ fontSize: '56px', marginBottom: '16px' }}>🚀</div>
          <h2 style={{ fontWeight: 700, marginBottom: '8px' }}>Ready to launch your AI agents</h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 24px', lineHeight: 1.7 }}>
            4 specialized AI agents will analyze your skill gaps, find the best courses, build a weekly schedule, and give you personalized career coaching.
          </p>
          <button onClick={runAgents} className="btn-primary" style={{ padding: '14px 36px', fontSize: '16px' }}>
            ⚡ Run AI Agents
          </button>
        </div>
      )}

      {/* Generating state */}
      {generating && (
        <div className="card" style={{ textAlign: 'center', padding: '60px 24px' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px', animation: 'spin 2s linear infinite', display: 'inline-block' }}>⚙️</div>
          <h2 style={{ fontWeight: 700, marginBottom: '8px' }}>Agents are working...</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
            This usually takes 30-60 seconds. Your agents are analyzing gaps, finding courses, and building your plan.
          </p>
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
            {['Analyzing gaps', 'Finding courses', 'Building schedule', 'Coaching'].map((s, i) => (
              <span key={s} className="badge badge-accent" style={{ fontSize: '12px', animation: `pulse 1s infinite ${i * 0.2}s` }}>{s}</span>
            ))}
          </div>
        </div>
      )}

      {/* Plan results */}
      {plan && (
        <>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
            {['plan', 'courses', 'schedule', 'coaching'].map(t => (
              <button key={t} style={tabStyle(t)} onClick={() => setTab(t)}>
                {{ plan: '🎯 Skill Plan', courses: '📚 Courses', schedule: '📅 Schedule', coaching: '🎤 Coaching' }[t]}
              </button>
            ))}
          </div>

          {/* Skill Plan tab */}
          {tab === 'plan' && (
            <div className="card">
              <h3 style={{ fontWeight: 700, marginBottom: '16px' }}>Skill Analysis & Priority Plan</h3>
              <div style={{ lineHeight: 1.8, color: 'var(--text-secondary)', fontSize: '14px', whiteSpace: 'pre-wrap' }}>
                {plan.skill_plan}
              </div>
            </div>
          )}

          {/* Courses tab */}
        {tab === 'courses' && (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
    {courses ? (
      Object.entries(courses).map(([skill, skillData]) => (
        <div key={skill} className="card">
          {/* Skill header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontWeight: 700, fontSize: '17px', textTransform: 'capitalize', marginBottom: '4px' }}>{skill}</h3>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span className={`badge ${skillData.status === 'MISSING' ? 'badge-red' : 'badge-yellow'}`}>
                  {skillData.status}
                </span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Priority: {skillData.priority?.toFixed(2)}
                </span>
              </div>
            </div>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              {skillData.courses?.length || 0} courses found
            </span>
          </div>

          {/* Course cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {(skillData.courses || []).map((course, i) => (
              <a
                key={i}
                href={course.url}
                target="_blank"
                rel="noreferrer"
                style={{ textDecoration: 'none' }}
              >
                <div style={{
                  display:      'flex',
                  gap:          '14px',
                  alignItems:   'flex-start',
                  padding:      '14px',
                  background:   'var(--bg-secondary)',
                  borderRadius: 'var(--radius-md)',
                  border:       '1px solid var(--border)',
                  cursor:       'pointer',
                  transition:   'all 0.15s',
                }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = 'var(--accent)'
                    e.currentTarget.style.background  = 'var(--accent-dim)'
                    e.currentTarget.style.transform   = 'translateY(-1px)'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.borderColor = 'var(--border)'
                    e.currentTarget.style.background  = 'var(--bg-secondary)'
                    e.currentTarget.style.transform   = 'translateY(0)'
                  }}
                >
                  {/* Thumbnail */}
                  {course.thumbnail ? (
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      style={{
                        width:        '140px',
                        height:       '80px',
                        borderRadius: 'var(--radius-sm)',
                        objectFit:    'cover',
                        flexShrink:   0,
                        border:       '1px solid var(--border)',
                      }}
                    />
                  ) : (
                    <div style={{
                      width:        '140px',
                      height:       '80px',
                      borderRadius: 'var(--radius-sm)',
                      background:   'var(--bg-card)',
                      border:       '1px solid var(--border)',
                      display:      'flex',
                      alignItems:   'center',
                      justifyContent: 'center',
                      fontSize:     '28px',
                      flexShrink:   0,
                    }}>
                      ▶
                    </div>
                  )}

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontWeight:   600,
                      fontSize:     '14px',
                      color:        'var(--text-primary)',
                      marginBottom: '6px',
                      lineHeight:   1.4,
                      display:      '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow:     'hidden',
                    }}>
                      {course.title}
                    </div>

                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '8px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        📺 {course.channel}
                      </span>
                      {course.duration && (
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          ⏱ {course.duration}
                        </span>
                      )}
                      {course.published && (
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          📅 {course.published}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{
                        fontSize:     '11px',
                        fontWeight:   600,
                        padding:      '3px 8px',
                        borderRadius: '999px',
                        background:   course.source === 'youtube' ? 'rgba(239,68,68,0.15)' : 'var(--accent-dim)',
                        color:        course.source === 'youtube' ? 'var(--red)' : 'var(--accent)',
                      }}>
                        {course.source === 'youtube' ? '▶ YouTube' : course.source === 'curated' ? '⭐ Curated' : '🔍 Search'}
                      </span>
                      <span style={{
                        fontSize:   '13px',
                        color:      'var(--accent)',
                        fontWeight: 600,
                        display:    'flex',
                        alignItems: 'center',
                        gap:        '4px',
                      }}>
                        Watch now →
                      </span>
                    </div>
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      ))
    ) : (
      <div className="card" style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
        <div style={{ fontSize: '40px', marginBottom: '12px' }}>📚</div>
        <p>Run the AI agents first to get course recommendations</p>
        <button onClick={() => setTab('plan')} className="btn-primary" style={{ marginTop: '16px', padding: '8px 20px' }}>
          ← Back to Plan
        </button>
      </div>
    )}
  </div>
)}

          {/* Schedule tab */}
          {tab === 'schedule' && (
            <div className="card">
              <h3 style={{ fontWeight: 700, marginBottom: '16px' }}>Week-by-Week Learning Schedule</h3>
              <div style={{ lineHeight: 1.9, color: 'var(--text-secondary)', fontSize: '14px', whiteSpace: 'pre-wrap' }}>
                {plan.schedule}
              </div>
            </div>
          )}

          {/* Coaching tab */}
          {tab === 'coaching' && (
            <div className="card" style={{ borderColor: 'var(--accent)', background: 'var(--accent-dim)' }}>
              <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                <div style={{ fontSize: '28px' }}>🎯</div>
                <div>
                  <h3 style={{ fontWeight: 700, marginBottom: '2px' }}>Your Personal Career Coach</h3>
                  <p style={{ fontSize: '13px', color: 'var(--accent)' }}>Powered by SkillForge AI</p>
                </div>
              </div>
              <div style={{ lineHeight: 1.9, fontSize: '14px', whiteSpace: 'pre-wrap', color: 'var(--text-primary)' }}>
                {plan.coaching}
              </div>
            </div>
          )}
        </>
      )}

      <style>{`
        @keyframes spin  { from { transform: rotate(0deg)   } to { transform: rotate(360deg) } }
        @keyframes pulse { 0%, 100% { opacity: 1 } 50% { opacity: 0.5 } }
      `}</style>
    </div>
  )
}