import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { registerCompany } from '../api/client'
import { login } from '../auth/auth'

export default function CompanyNew() {
  const navigate = useNavigate()
  const [form, setForm]       = useState({ name: '', email: '', password: '', confirm: '', industry: '', website: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')

  const submit = async () => {
    if (!form.name || !form.email || !form.password) return setError('Name, email and password required')
    if (form.password.length < 6)       return setError('Password must be at least 6 characters')
    if (form.password !== form.confirm) return setError('Passwords do not match')
    setLoading(true); setError('')
    try {
      const res = await registerCompany({
        name:     form.name,
        email:    form.email,
        password: form.password,
        industry: form.industry,
        website:  form.website,
      })
      login('company', res.data.id, res.data.name)
      navigate(`/company/${res.data.id}`)
    } catch (e) {
      setError(e.response?.data?.detail || 'Registration failed')
    } finally { setLoading(false) }
  }

  return (
    <div className="page-sm">
      <h1 style={{ fontWeight: 800, fontSize: '28px', marginBottom: '8px' }}>Register Company</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
        Post jobs and onboard your team with AI
      </p>

      <div className="card">
        <div className="form-group">
          <label className="label">Company Name</label>
          <input placeholder="TechCorp India"
            value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        </div>

        <div className="form-group">
          <label className="label">Company Email</label>
          <input type="email" placeholder="hr@techcorp.in"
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
          <label className="label">Industry (optional)</label>
          <input placeholder="Software Development"
            value={form.industry} onChange={e => setForm({ ...form, industry: e.target.value })} />
        </div>

        <div className="form-group">
          <label className="label">Website (optional)</label>
          <input placeholder="https://yourcompany.com"
            value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} />
        </div>

        {error && <p className="error-msg">{error}</p>}

        <button className="btn-primary"
          style={{ width: '100%', padding: '12px', marginTop: '8px' }}
          onClick={submit} disabled={loading}>
          {loading ? 'Registering...' : 'Register Company →'}
        </button>

        <p style={{ textAlign: 'center', marginTop: '16px', fontSize: '14px', color: 'var(--text-secondary)' }}>
          Already registered? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  )
}
