import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { getCompany, getCompanyJobs, deleteJob, getCompanyEmployees, getUserResumes, generateRoadmap } from '../api/client'

export default function CompanyDashboard() {
  const { id }   = useParams()
  const navigate = useNavigate()
  const [company,   setCompany]   = useState(null)
  const [jobs,      setJobs]      = useState([])
  const [employees, setEmployees] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [modal,     setModal]     = useState(null)  // { jobId, jobTitle }

  useEffect(() => {
    Promise.all([getCompany(id), getCompanyJobs(id), getCompanyEmployees(id)])
      .then(([c, j, e]) => {
        setCompany(c.data)
        setJobs(j.data)
        setEmployees(e.data.employees || [])
      })
      .finally(() => setLoading(false))
  }, [id])

  const handleDelete = async (jobId) => {
    await deleteJob(jobId)
    setJobs(jobs.filter(j => j.id !== jobId))
  }

  if (loading) return <div className="page" style={{ color: 'var(--text-muted)' }}>Loading...</div>
  if (!company) return <div className="page"><p className="error-msg">Company not found</p></div>

  return (
    <div className="page">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontWeight: 800, fontSize: '32px', marginBottom: '8px' }}>{company.name}</h1>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
            {company.industry && <span className="badge badge-accent">{company.industry}</span>}
            {company.website  && <a href={company.website} target="_blank" rel="noreferrer" style={{ fontSize: '13px' }}>{company.website}</a>}
          </div>
        </div>
        <Link to={`/company/${id}/jobs/new`}>
          <button className="btn-primary">+ Post New Job</button>
        </Link>
      </div>

      {/* Quick nav */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '28px', flexWrap: 'wrap' }}>
        <button onClick={() => navigate(`/company/${id}/analytics`)} className="btn-ghost">📊 Analytics</button>
        <button onClick={() => navigate(`/company/${id}/employees`)} className="btn-ghost">👥 Team</button>
        <button onClick={() => navigate(`/company/${id}/users`)}     className="btn-ghost">🔍 Browse Users</button>
        <button onClick={() => navigate(`/company/${id}/jobs/new`)}  className="btn-ghost">+ Post Job</button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        {[
          { label: 'Total Jobs',   value: jobs.length },
          { label: 'Employees',    value: employees.length },
          { label: 'Total Skills', value: jobs.reduce((acc, j) => acc + (j.required_skills?.skills?.length || 0), 0) },
        ].map(s => (
          <div key={s.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--accent)' }}>{s.value}</div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Jobs list */}
      <h2 style={{ fontWeight: 700, marginBottom: '16px' }}>Job Postings</h2>
      {jobs.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '48px' }}>
          No jobs posted yet. <Link to={`/company/${id}/jobs/new`}>Post your first job →</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {jobs.map(job => (
            <div key={job.id} className="card" style={{
              display: 'flex', justifyContent: 'space-between',
              alignItems: 'center', flexWrap: 'wrap', gap: '12px',
            }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '16px', marginBottom: '4px' }}>{job.job_title}</div>
                {job.job_description && (
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>{job.job_description}</p>
                )}
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  {job.required_skills?.skills?.length || 0} required skills · Job #{job.id}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button onClick={() => navigate(`/job/${job.id}`)}
                  className="btn-ghost" style={{ fontSize: '13px', padding: '7px 14px' }}>
                  View Details
                </button>
                <button onClick={() => setModal({ jobId: job.id, jobTitle: job.job_title })}
                  className="btn-primary" style={{ fontSize: '13px', padding: '7px 14px' }}>
                  + Add Candidate
                </button>
                <button onClick={() => handleDelete(job.id)} style={{
                  background: 'var(--red-dim)', color: 'var(--red)', border: 'none',
                  borderRadius: 'var(--radius-sm)', padding: '7px 14px',
                  fontSize: '13px', cursor: 'pointer',
                }}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Candidate Modal */}
      {modal && (
        <AddCandidateModal
          jobId={modal.jobId}
          jobTitle={modal.jobTitle}
          employees={employees}
          onClose={() => setModal(null)}
          onSuccess={(roadmapId) => {
            setModal(null)
            navigate(`/roadmap/${roadmapId}/full`)
          }}
        />
      )}
    </div>
  )
}


function AddCandidateModal({ jobId, jobTitle, employees, onClose, onSuccess }) {
  const [selected,  setSelected]  = useState(null)
  const [resumes,   setResumes]   = useState([])
  const [resumeId,  setResumeId]  = useState(null)
  const [loading,   setLoading]   = useState(false)
  const [fetching,  setFetching]  = useState(false)
  const [error,     setError]     = useState('')


  const selectEmployee = async (emp) => {
    setSelected(emp)
    setResumeId(null)
    setResumes([])
    setFetching(true)
    try {
      const res = await getUserResumes(emp.user_id)
      setResumes(res.data)
      if (res.data.length > 0) setResumeId(res.data[0].id)
    } catch { setError('Failed to load resumes') }
    finally  { setFetching(false) }
  }

  const handleGenerate = async () => {
    if (!selected || !resumeId) return setError('Select employee and resume')
    setLoading(true); setError('')
    try {
      const res = await generateRoadmap(resumeId, jobId)
      onSuccess(res.data.id)
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to generate roadmap')
    } finally { setLoading(false) }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, padding: '24px',
    }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div style={{
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)', width: '100%', maxWidth: '520px',
        maxHeight: '80vh', overflow: 'hidden', display: 'flex', flexDirection: 'column',
      }}>
        {/* Modal header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontWeight: 700, fontSize: '17px', marginBottom: '2px' }}>Add Candidate</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>For: {jobTitle}</p>
          </div>
          <button onClick={onClose} style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', color: 'var(--text-secondary)', padding: '6px 10px', cursor: 'pointer', fontSize: '16px' }}>✕</button>
        </div>

        {/* Modal body */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>

          {/* Step 1 — pick employee */}
          <div style={{ marginBottom: '20px' }}>
            <label className="label">Select Employee</label>
            {employees.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No employees in your company yet</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
                {employees.map(emp => (
                  <div key={emp.user_id}
                    onClick={() => selectEmployee(emp)}
                    style={{
                      padding:      '10px 14px',
                      borderRadius: 'var(--radius-md)',
                      border:       `2px solid ${selected?.user_id === emp.user_id ? 'var(--accent)' : 'var(--border)'}`,
                      background:   selected?.user_id === emp.user_id ? 'var(--accent-dim)' : 'var(--bg-secondary)',
                      cursor:       'pointer', display: 'flex', alignItems: 'center', gap: '12px',
                    }}>
                    <div style={{
                      width: '34px', height: '34px', borderRadius: '50%', flexShrink: 0,
                      background: 'var(--accent-dim)', border: '2px solid var(--accent)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 700, fontSize: '14px', color: 'var(--accent)',
                    }}>
                      {emp.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '14px' }}>
                        {selected?.user_id === emp.user_id && <span style={{ color: 'var(--accent)', marginRight: '6px' }}>✓</span>}
                        {emp.name}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{emp.email}</div>
                    </div>
                    {emp.latest_coverage !== null && (
                      <div style={{ marginLeft: 'auto', fontSize: '13px', fontWeight: 700, color: emp.latest_coverage > 0.6 ? 'var(--green)' : 'var(--yellow)' }}>
                        {Math.round(emp.latest_coverage * 100)}%
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Step 2 — pick resume */}
          {selected && (
            <div style={{ marginBottom: '16px' }}>
              <label className="label">Select Resume</label>
              {fetching ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Loading resumes...</p>
              ) : resumes.length === 0 ? (
                <p style={{ color: 'var(--red)', fontSize: '14px' }}>This employee has no resumes uploaded yet</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {resumes.map(r => (
                    <div key={r.id}
                      onClick={() => setResumeId(r.id)}
                      style={{
                        padding:      '10px 14px',
                        borderRadius: 'var(--radius-md)',
                        border:       `2px solid ${resumeId === r.id ? 'var(--accent)' : 'var(--border)'}`,
                        background:   resumeId === r.id ? 'var(--accent-dim)' : 'var(--bg-secondary)',
                        cursor:       'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      }}>
                      <span style={{ fontWeight: 600, fontSize: '14px' }}>
                        {resumeId === r.id && <span style={{ color: 'var(--accent)', marginRight: '6px' }}>✓</span>}
                        Resume #{r.id}
                      </span>
                      <span style={{ fontSize: '13px', color: 'var(--accent)' }}>
                        {r.extracted_skills?.skills?.length || 0} skills
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {error && <p className="error-msg">{error}</p>}
        </div>

        {/* Modal footer */}
        <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border)', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button
            onClick={handleGenerate}
            disabled={!selected || !resumeId || loading}
            className="btn-primary"
            style={{ opacity: (!selected || !resumeId) ? 0.5 : 1 }}>
            {loading ? 'Generating...' : '⚡ Generate Roadmap →'}
          </button>
        </div>
      </div>
    </div>
  )
}