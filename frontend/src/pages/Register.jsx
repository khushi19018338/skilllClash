import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { registerUser, listCompanies } from '../api/client'
import { login } from '../auth/auth'

export default function Register() {
  const navigate  = useNavigate()
  const [form, setForm]         = useState({ name: '', email: '', password: '', confirm: '', company_id: '' })
  const [companies, setCompanies] = useState([])
  const [showPass,  setShowPass]  = useState(false)
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')

  useState(() => {
    listCompanies().then(r => setCompanies(r.data)).catch(() => {})
  }, [])

  const submit = async () => {
    if (!form.name || !form.email || !form.password) return setError('All fields required')
    if (form.password.length < 6)   return setError('Password must be at least 6 characters')
    if (form.password !== form.confirm) return setError('Passwords do not match')
    setLoading(true); setError('')
    try {
      const res = await registerUser({
        name:       form.name,
        email:      form.email,
        password:   form.password,
        company_id: form.company_id ? parseInt(form.company_id) : null,
      })
      login('user', res.data.id, res.data.name)
      navigate(`/employee/${res.data.id}`)
    } catch (e) {
      setError(e.response?.data?.detail || 'Registration failed')
    } finally { setLoading(false) }
  }

  return (
    <div className="page-sm">
      <h1 style={{ fontWeight: 800, fontSize: '28px', marginBottom: '8px' }}>Create Account</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
        Get your personalized skill roadmap
      </p>

      <div className="card">
        <div className="form-group">
          <label className="label">Full Name</label>
          <input placeholder="Rahul Sharma"
            value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        </div>

        <div className="form-group">
          <label className="label">Email</label>
          <input type="email" placeholder="rahul@gmail.com"
            value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
        </div>

        <div className="form-group">
          <label className="label">Password</label>
          <div style={{ position: 'relative' }}>
            <input type={showPass ? 'text' : 'password'} placeholder="Min 6 characters"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              style={{ paddingRight: '44px' }} />
            <button onClick={() => setShowPass(s => !s)} style={{
              position: 'absolute', right: '12px', top: '50%',
              transform: 'translateY(-50%)', background: 'none',
              color: 'var(--text-muted)', fontSize: '13px', padding: 0,
            }}>
              {showPass ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <div className="form-group">
          <label className="label">Confirm Password</label>
          <input type="password" placeholder="Repeat password"
            value={form.confirm} onChange={e => setForm({ ...form, confirm: e.target.value })} />
        </div>

        <div className="form-group">
          <label className="label">Company (optional)</label>
          <select value={form.company_id}
            onChange={e => setForm({ ...form, company_id: e.target.value })}>
            <option value="">— Standalone / Fresh Graduate —</option>
            {companies.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        {error && <p className="error-msg">{error}</p>}

        <button className="btn-primary"
          style={{ width: '100%', padding: '12px', marginTop: '8px' }}
          onClick={submit} disabled={loading}>
          {loading ? 'Creating account...' : 'Create Account →'}
        </button>

        <p style={{ textAlign: 'center', marginTop: '16px', fontSize: '14px', color: 'var(--text-secondary)' }}>
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  )
}