import { Link } from 'react-router-dom'
import { getAuth } from '../auth/auth'

export default function Unauthorized() {
  const auth = getAuth()
  return (
    <div className="page-sm" style={{ textAlign: 'center', paddingTop: '80px' }}>
      <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔒</div>
      <h1 style={{ fontWeight: 800, fontSize: '28px', marginBottom: '8px' }}>Access Denied</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
        You don't have permission to view this page.
      </p>
      <Link to={auth ? (auth.role === 'user' ? `/employee/${auth.id}` : `/company/${auth.id}`) : '/login'}>
        <button className="btn-primary" style={{ padding: '10px 28px' }}>
          Go to my dashboard
        </button>
      </Link>
    </div>
  )
}