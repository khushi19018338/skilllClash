import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { loginUser, loginCompany } from '../api/client'
import { login } from '../auth/auth'

export default function Login() {
  const navigate = useNavigate()
  const [role,     setRole]     = useState('user')
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')

  const submit = async () => {
    if (!email || !password) return setError('Email and password required')
    setLoading(true); setError('')
    try {
      const fn  = role === 'user' ? loginUser : loginCompany
      const res = await fn({ email, password })
      login(role, res.data.id, res.data.name)
      navigate(role === 'user' ? `/employee/${res.data.id}` : `/company/${res.data.id}`)
    } catch (e) {
      setError(e.response?.data?.detail || 'Login failed')
    } finally { setLoading(false) }
  }

  return (
    <div className="page-sm">
      <h1 style={{ fontWeight: 800, fontSize: '28px', marginBottom: '8px' }}>Welcome back</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
        Log in to access your dashboard
      </p>

      <div className="card">
        {/* Role toggle */}
        <div style={{
          display: 'flex', background: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-sm)', padding: '4px',
          marginBottom: '24px', gap: '4px',
        }}>
          {['user', 'company'].map(r => (
            <button key={r} onClick={() => { setRole(r); setError('') }} style={{
              flex: 1, padding: '8px', borderRadius: 'var(--radius-sm)',
              background: role === r ? 'var(--accent)' : 'transparent',
              color:      role === r ? '#fff' : 'var(--text-secondary)',
              fontWeight: role === r ? 600 : 400,
              fontSize: '14px', border: 'none',
            }}>
              {r === 'user' ? '👤 Employee' : '🏢 Company'}
            </button>
          ))}
        </div>

        <div className="form-group">
          <label className="label">Email</label>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={e => { setEmail(e.target.value); setError('') }}
          />
        </div>

        <div className="form-group">
          <label className="label">Password</label>
          <div style={{ position: 'relative' }}>
            <input
              type={showPass ? 'text' : 'password'}
              placeholder="••••••••"
              value={password}
              onChange={e => { setPassword(e.target.value); setError('') }}
              onKeyDown={e => e.key === 'Enter' && submit()}
              style={{ paddingRight: '56px' }}
            />
            <button onClick={() => setShowPass(s => !s)} style={{
              position: 'absolute', right: '12px', top: '50%',
              transform: 'translateY(-50%)', background: 'none',
              color: 'var(--text-muted)', fontSize: '13px', padding: 0,
              border: 'none', cursor: 'pointer',
            }}>
              {showPass ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        {error && <p className="error-msg">{error}</p>}

        <button className="btn-primary"
          style={{ width: '100%', padding: '12px', marginTop: '8px' }}
          onClick={submit} disabled={loading}>
          {loading ? 'Logging in...' : 'Log In →'}
        </button>

        <p style={{ textAlign: 'center', marginTop: '16px', fontSize: '14px', color: 'var(--text-secondary)' }}>
          {role === 'user'
            ? <> No account? <Link to="/register">Register here</Link> </>
            : <> New company? <Link to="/company/new">Register here</Link> </>
          }
        </p>
      </div>
    </div>
  )
}