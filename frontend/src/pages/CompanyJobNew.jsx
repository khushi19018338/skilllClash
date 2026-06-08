import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { uploadJobText } from '../api/client'

export default function CompanyJobNew() {
  const { id }    = useParams()
  const navigate  = useNavigate()
  const [form, setForm]       = useState({ job_title: '', job_description: '', job_text: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  const submit = async () => {
    if (!form.job_title || !form.job_text) return setError('Title and description required')
    setLoading(true); setError('')
    try {
      await uploadJobText({ company_id: parseInt(id), ...form })
      navigate(`/company/${id}`)
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to post job')
    } finally { setLoading(false) }
  }

  return (
    <div className="page-sm">
      <h1 style={{ fontWeight: 800, fontSize: '28px', marginBottom: '4px' }}>Post a Job</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
        Our AI will extract required skills automatically
      </p>

      <div className="card">
        <div className="form-group">
          <label className="label">Job Title</label>
          <input placeholder="e.g. Backend Engineer"
            value={form.job_title}
            onChange={e => setForm({ ...form, job_title: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="label">Short Description (optional)</label>
          <input placeholder="One line summary"
            value={form.job_description}
            onChange={e => setForm({ ...form, job_description: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="label">Full Job Description</label>
          <textarea rows={10} placeholder="Paste full job description here. Be detailed — our AI extracts skills, levels, and weights from this text."
            value={form.job_text}
            onChange={e => setForm({ ...form, job_text: e.target.value })}
            style={{ resize: 'vertical' }} />
        </div>

        {error && <p className="error-msg">{error}</p>}
        <button className="btn-primary" style={{ width: '100%', padding: '12px' }}
          onClick={submit} disabled={loading}>
          {loading ? 'Extracting skills & posting...' : 'Post Job →'}
        </button>
      </div>
    </div>
  )
}