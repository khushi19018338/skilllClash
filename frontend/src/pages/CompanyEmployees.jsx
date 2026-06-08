import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getCompanyEmployees } from '../api/client'

export default function CompanyEmployees() {
  const { id }   = useParams()
  const navigate = useNavigate()
  const [employees, setEmployees] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [search,    setSearch]    = useState('')

  useEffect(() => {
    getCompanyEmployees(id).then(r => setEmployees(r.data.employees || [])).finally(() => setLoading(false))
  }, [id])

  const filtered = employees.filter(e =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.email.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <div className="page" style={{ color: 'var(--text-muted)' }}>Loading...</div>

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontWeight: 800, fontSize: '28px', marginBottom: '4px' }}>Employees</h1>
          <p style={{ color: 'var(--text-secondary)' }}>{employees.length} total members</p>
        </div>
        <input
          placeholder="Search by name or email..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ width: '260px' }}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
          {search ? 'No employees match your search' : 'No employees yet'}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filtered.map((emp, i) => {
            const cov = emp.latest_coverage !== null ? Math.round(emp.latest_coverage * 100) : null
            return (
              <div key={i} className="card" style={{
                display: 'flex', justifyContent: 'space-between',
                alignItems: 'center', flexWrap: 'wrap', gap: '12px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{
                    width: '42px', height: '42px', borderRadius: '50%',
                    background: 'var(--accent-dim)', border: '2px solid var(--accent)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 700, fontSize: '15px', color: 'var(--accent)', flexShrink: 0,
                  }}>
                    {emp.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '15px', marginBottom: '2px' }}>{emp.name}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{emp.email}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '24px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--accent)' }}>{emp.total_roadmaps}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>roadmaps</div>
                  </div>

                  {cov !== null && (
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '18px', fontWeight: 800, color: cov > 60 ? 'var(--green)' : 'var(--yellow)' }}>
                        {cov}%
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>readiness</div>
                    </div>
                  )}

                  {cov !== null && (
                    <div style={{ width: '80px' }}>
                      <div style={{ height: '6px', background: 'var(--bg-secondary)', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ width: `${cov}%`, height: '100%', background: cov > 60 ? 'var(--green)' : 'var(--yellow)', borderRadius: '999px' }} />
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '8px' }}>
                    {emp.latest_roadmap_id && (
                      <button onClick={() => navigate(`/roadmap/${emp.latest_roadmap_id}/full`)}
                        className="btn-ghost" style={{ padding: '6px 12px', fontSize: '13px' }}>
                        Roadmap
                      </button>
                    )}
             <button onClick={() => navigate(`/employee-profile/${emp.user_id}`)}>Profile →</button>

                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}