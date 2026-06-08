import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { getAuth, logout, isUser, isCompany, getMyId } from '../auth/auth'

export default function Navbar() {
  const pathName = useLocation().pathname
  const navigate = useNavigate()
  const auth     = getAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef  = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleLogout = () => {
    logout()
    setMenuOpen(false)
    navigate('/login')
  }

  const navLink = (to, label) => (
    <Link to={to} style={{
      fontSize:     '14px',
      color:        pathName === to ? 'var(--text-primary)' : 'var(--text-secondary)',
      padding:      '4px 0',
      fontWeight:   pathName === to ? 600 : 400,
      borderBottom: pathName === to ? '2px solid var(--accent)' : '2px solid transparent',
    }}>
      {label}
    </Link>
  )

  return (
    <nav style={{
      background:     'var(--bg-secondary)',
      borderBottom:   '1px solid var(--border)',
      padding:        '0 32px',
      height:         '60px',
      display:        'flex',
      alignItems:     'center',
      justifyContent: 'space-between',
      position:       'sticky',
      top:            0,
      zIndex:         100,
    }}>
      {/* Left */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
        <Link to="/" style={{ fontWeight: 800, fontSize: '18px', color: 'var(--text-primary)', textDecoration: 'none', letterSpacing: '-0.5px' }}>
          Skill<span style={{ color: 'var(--accent)' }}>Forge</span>
        </Link>

        {/* Show relevant nav links based on role */}
        <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
          {!auth && navLink('/', 'Home')}
          {isUser()    && navLink('/analyze', 'Analyze')}
          {isUser()    && navLink(`/employee/${getMyId()}`, 'My Dashboard')}
          {isCompany() && navLink(`/company/${getMyId()}`, 'Dashboard')}
          {isCompany() && navLink(`/company/${getMyId()}/jobs/new`, 'Post Job')}
        </div>
      </div>

      {/* Right */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {!auth ? (
          <>
            <Link to="/login">
              <button className="btn-ghost" style={{ padding: '7px 16px' }}>Log In</button>
            </Link>
            <Link to="/register">
              <button className="btn-primary" style={{ padding: '7px 16px' }}>Get Started</button>
            </Link>
          </>
        ) : (
          <div ref={menuRef} style={{ position: 'relative' }}>
            <button
              onClick={() => setMenuOpen(o => !o)}
              style={{
                display:      'flex',
                alignItems:   'center',
                gap:          '8px',
                padding:      '7px 14px',
                background:   menuOpen ? 'var(--bg-hover)' : 'var(--bg-card)',
                border:       '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                color:        'var(--text-primary)',
                fontSize:     '14px',
              }}>
              <span>{isUser() ? '👤' : '🏢'}</span>
              <span style={{ fontWeight: 600, maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {auth.name}
              </span>
              <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                {menuOpen ? '▲' : '▼'}
              </span>
            </button>

            {menuOpen && (
              <div style={{
                position:     'absolute', right: 0, top: 'calc(100% + 8px)',
                background:   'var(--bg-card)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius-lg)', padding: '8px',
                minWidth:     '200px', boxShadow: 'var(--shadow-lg)', zIndex: 200,
              }}>
                <div style={{ padding: '8px 12px 10px', borderBottom: '1px solid var(--border)', marginBottom: '6px' }}>
                  <p style={{ fontSize: '13px', fontWeight: 600, marginBottom: '2px' }}>{auth.name}</p>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                    {auth.role} · ID #{auth.id}
                  </p>
                </div>

            {[
isUser()    && { to: `/employee/${auth.id}`,         icon: '👤', label: 'My Profile'    },
isUser()    && { to: '/analyze',                     icon: '⚡', label: 'New Analysis'   },
isUser()    && { to: `/employee/${auth.id}#roadmaps`, icon: '🤖', label: 'AI Agent Plan' },
isCompany() && { to: `/company/${auth.id}`,          icon: '🏢', label: 'Dashboard'      },
isCompany() && { to: `/company/${auth.id}/jobs/new`, icon: '＋', label: 'Post Job'       },
isCompany() && { to: `/company/${auth.id}/analytics`,icon: '📊', label: 'Analytics'      },
isCompany() && { to: `/company/${auth.id}/employees`,icon: '👥', label: 'Team'           },
isCompany() && { to: `/company/${auth.id}/users`,    icon: '🔍', label: 'Browse Users'   },

].filter(Boolean).map(item => (

                  <Link key={item.to} to={item.to}
                    onClick={() => setMenuOpen(false)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '10px',
                      padding: '8px 12px', borderRadius: 'var(--radius-sm)',
                      fontSize: '14px', color: 'var(--text-primary)', textDecoration: 'none',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <span style={{ fontSize: '15px' }}>{item.icon}</span>
                    {item.label}
                  </Link>
                ))}

                <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '6px 0' }} />
                <button onClick={handleLogout}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: '10px',
                    padding: '8px 12px', borderRadius: 'var(--radius-sm)',
                    background: 'transparent', color: 'var(--red)',
                    fontSize: '14px', textAlign: 'left',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--red-dim)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <span>🚪</span> Log Out
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  )
}