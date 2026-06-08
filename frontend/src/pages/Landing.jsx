import { Link } from 'react-router-dom'

export default function Landing() {
  return (
    <div style={{ minHeight: 'calc(100vh - 60px)' }}>

      {/* Hero */}
      <div style={{
        textAlign:  'center',
        padding:    '100px 24px 80px',
        background: 'radial-gradient(ellipse at 50% 0%, rgba(108,99,255,0.12) 0%, transparent 70%)',
      }}>
        <div className="badge badge-accent" style={{ marginBottom: '20px' }}>
          AI-Powered Career Engine
        </div>

        <h1 style={{
          fontSize:      'clamp(36px, 6vw, 68px)',
          fontWeight:    800,
          lineHeight:    1.1,
          letterSpacing: '-2px',
          marginBottom:  '20px',
        }}>
          Close your skill gap.<br />
          <span style={{ color: 'var(--accent)' }}>Land the role.</span>
        </h1>

        <p style={{
          color:     'var(--text-secondary)',
          fontSize:  '18px',
          maxWidth:  '540px',
          margin:    '0 auto 40px',
          lineHeight: 1.7,
        }}>
          Upload your resume and a job description. SkillForge AI analyzes
          your gaps and builds a personalized learning roadmap in seconds.
        </p>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/analyze">
            <button className="btn-primary" style={{ padding: '14px 32px', fontSize: '16px' }}>
              Analyze My Skills →
            </button>
          </Link>
          <Link to="/company/new">
            <button className="btn-ghost" style={{ padding: '14px 32px', fontSize: '16px' }}>
              I'm a Company
            </button>
          </Link>
        </div>
      </div>

      {/* Features */}
      <div style={{
        maxWidth: '1100px',
        margin:   '0 auto',
        padding:  '0 24px 80px',
        display:  'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap:      '20px',
      }}>
        {[
          { icon: '🧠', title: 'AI Skill Extraction',    desc: 'Extracts skills from your resume including projects, achievements, and work experience.' },
          { icon: '📊', title: 'Gap Analysis Engine',    desc: 'Compares your skills against job requirements with weighted priority scoring.' },
          { icon: '🗺️', title: 'Adaptive Roadmap',       desc: 'Generates a dependency-aware learning path using graph algorithms.' },
          { icon: '🏢', title: 'Company Onboarding',     desc: 'Companies post jobs and employees get personalized training plans automatically.' },
        ].map(f => (
          <div key={f.title} className="card" style={{ transition: 'border-color 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
          >
            <div style={{ fontSize: '28px', marginBottom: '12px' }}>{f.icon}</div>
            <h3 style={{ marginBottom: '8px', fontWeight: 700 }}>{f.title}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.6 }}>{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}