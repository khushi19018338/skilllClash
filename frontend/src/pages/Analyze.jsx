import { useState,useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { uploadResume, uploadJobText, generateRoadmap } from '../api/client'
import { getAuth } from '../auth/auth'
import { listCompanies, getCompanyJobs,getUser } from '../api/client'
import { useToast } from '../components/Toast'

export default function Analyze() {
  const auth = getAuth()
const toast = useToast()

  const navigate = useNavigate()
  const [step, setStep]       = useState(1)
  const [file, setFile]       = useState(null)
  const [resumeId, setResumeId] = useState(null)
  const [jobId, setJobId]     = useState(null)
  const [jobForm, setJobForm] = useState({ company_id: '', job_title: '', job_description: '', job_text: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
const [companies,     setCompanies]     = useState([])
const [companyJobs,   setCompanyJobs]   = useState([])
const [selectedCompany, setSelectedCompany] = useState('')
const [selectedJob,     setSelectedJob]     = useState(null)
const [jobsLoading,     setJobsLoading]     = useState(false)
  const uploadResumeStep = async () => {
if (!file) return setError('Please select a resume file')
    setLoading(true); setError('')
    try {
      const fd = new FormData()
fd.append('user_id', auth.id)
      fd.append('file', file)
      const res = await uploadResume(fd)
      setResumeId(res.data.id)
      setStep(2)
    } catch (e) {
      setError(e.response?.data?.detail || 'Upload failed')
      toast('Upload failed. Try again.', 'error')

    } finally { setLoading(false) }
  }
// replace the company fetch useEffect with this:
useEffect(() => {
  if (auth?.role === 'user') {
    // if user has company_id from their profile, only load that company
    getUser(auth.id).then(res => {
      const companyId = res.data.company_id
      if (companyId) {
        // user is an employee — only their company
        setCompanies([])          // hide company picker
        setSelectedCompany(companyId.toString())
        getCompanyJobs(companyId).then(r => setCompanyJobs(r.data))
      } else {
        // standalone user — show all companies
        listCompanies().then(r => setCompanies(r.data))
      }
    })
  }
}, [])

const onCompanyChange = async (companyId) => {
  setSelectedCompany(companyId)
  setSelectedJob(null)
  setCompanyJobs([])
  if (!companyId) return
  setJobsLoading(true)
  try {
    const res = await getCompanyJobs(companyId)
    setCompanyJobs(res.data)
  } catch { } finally { setJobsLoading(false) }
}
const uploadJobStep = async () => {
  if (!selectedJob) return setError('Please select a job')
  setLoading(true); setError('')
  try {
    setJobId(selectedJob.id)
    setStep(3)
  } catch (e) {
    setError('Something went wrong')
    toast('Upload failed. Try again.', 'error')

  } finally { setLoading(false) }
}

  const generateStep = async () => {
    setLoading(true); setError('')
    try {
      const res = await generateRoadmap(resumeId, jobId)
      toast('Roadmap generated successfully!', 'success')

      navigate(`/roadmap/${res.data.id}`)
    } catch (e) {
      setError(e.response?.data?.detail || 'Generation failed')
      toast('Generation failed. Try again.', 'error')
    } finally { setLoading(false) }
  }

  return (
    <div className="page-sm">
      {/* Progress */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '40px' }}>
        {['Upload Resume', 'Job Description', 'Generate'].map((s, i) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: i < 2 ? 1 : 'none' }}>
            <div style={{
              width:        '28px', height: '28px',
              borderRadius: '50%',
              background:   step > i + 1 ? 'var(--green)' : step === i + 1 ? 'var(--accent)' : 'var(--bg-card)',
              border:       `2px solid ${step >= i + 1 ? 'transparent' : 'var(--border)'}`,
              display:      'flex', alignItems: 'center', justifyContent: 'center',
              fontSize:     '12px', fontWeight: 700, flexShrink: 0,
            }}>
              {step > i + 1 ? '✓' : i + 1}
            </div>
            <span style={{ fontSize: '13px', color: step === i + 1 ? 'var(--text-primary)' : 'var(--text-muted)', whiteSpace: 'nowrap' }}>
              {s}
            </span>
            {i < 2 && <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />}
          </div>
        ))}
      </div>

      {/* Step 1 */}
      {step === 1 && (
        <div className="card">
          <h2 style={{ fontWeight: 700, marginBottom: '4px' }}>Upload Your Resume</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px' }}>
            PDF format recommended for best extraction results
          </p>

     

          <div className="form-group">
            <label className="label">Resume File (PDF)</label>
            <div style={{
              border:        '2px dashed var(--border)',
              borderRadius:  'var(--radius-md)',
              padding:       '32px',
              textAlign:     'center',
              cursor:        'pointer',
              transition:    'border-color 0.2s',
              background:    file ? 'var(--accent-dim)' : 'transparent',
              borderColor:   file ? 'var(--accent)' : 'var(--border)',
            }}
              onClick={() => document.getElementById('resume-file').click()}
              onDragOver={e => e.preventDefault()}
              onDrop={e => { e.preventDefault(); setFile(e.dataTransfer.files[0]) }}
            >
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>📄</div>
              <p style={{ color: file ? 'var(--accent)' : 'var(--text-secondary)', fontSize: '14px' }}>
                {file ? file.name : 'Click or drag & drop your resume'}
              </p>
            </div>
            <input id="resume-file" type="file" accept=".pdf,.docx"
              style={{ display: 'none' }}
              onChange={e => setFile(e.target.files[0])} />
          </div>

          {error && <p className="error-msg">{error}</p>}
          <button className="btn-primary" style={{ width: '100%', padding: '12px' }}
            onClick={uploadResumeStep} disabled={loading}>
            {loading ? 'Uploading...' : 'Upload Resume →'}
          </button>
        </div>
      )}

      {/* Step 2 */}
{step === 2 && (
  <div className="card">
    <h2 style={{ fontWeight: 700, marginBottom: '4px' }}>Select Target Job</h2>
    <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px' }}>
      Pick a company and job role you want to target
    </p>

    {/* Company picker */}
{companies.length > 0 && (
  <div className="form-group">
    <label className="label">Select Company</label>
    <select value={selectedCompany} onChange={e => onCompanyChange(e.target.value)}>
      <option value="">— Choose a company —</option>
      {companies.map(c => (
        <option key={c.id} value={c.id}>{c.name} {c.industry ? `· ${c.industry}` : ''}</option>
      ))}
    </select>
  </div>
)}

{/* If employee — show which company they're locked to */}
{companies.length === 0 && selectedCompany && (
  <div style={{
    padding: '12px 16px', background: 'var(--accent-dim)',
    border: '1px solid var(--accent)', borderRadius: 'var(--radius-md)',
    marginBottom: '16px', fontSize: '14px',
  }}>
    🏢 Showing jobs from your company only
  </div>
)}

    {/* Job picker */}
    {selectedCompany && (
      <div className="form-group">
        <label className="label">Select Job Role</label>
        {jobsLoading ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Loading jobs...</p>
        ) : companyJobs.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
            No jobs posted by this company yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {companyJobs.map(job => (
              <div key={job.id}
                onClick={() => setSelectedJob(job)}
                style={{
                  padding:      '14px 16px',
                  borderRadius: 'var(--radius-md)',
                  border:       `2px solid ${selectedJob?.id === job.id ? 'var(--accent)' : 'var(--border)'}`,
                  background:   selectedJob?.id === job.id ? 'var(--accent-dim)' : 'var(--bg-secondary)',
                  cursor:       'pointer',
                  transition:   'all 0.15s',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '15px', marginBottom: '4px' }}>
                      {selectedJob?.id === job.id && <span style={{ color: 'var(--accent)', marginRight: '6px' }}>✓</span>}
                      {job.job_title}
                    </div>
                    {job.job_description && (
                      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                        {job.job_description}
                      </p>
                    )}
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {job.required_skills?.skills?.length || 0} required skills · Job #{job.id}
                    </div>
                  </div>
                  {/* Top skills preview */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', maxWidth: '160px', justifyContent: 'flex-end' }}>
                    {(job.required_skills?.skills || []).slice(0, 3).map((s, i) => (
                      <span key={i} style={{
                        fontSize: '11px', padding: '2px 8px', borderRadius: '999px',
                        background: 'var(--bg-card)', border: '1px solid var(--border)',
                        color: 'var(--text-secondary)', textTransform: 'capitalize',
                      }}>
                        {s.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    )}

    {error && <p className="error-msg">{error}</p>}

    <button className="btn-primary"
      style={{ width: '100%', padding: '12px', marginTop: '16px', opacity: selectedJob ? 1 : 0.5 }}
      onClick={uploadJobStep} disabled={!selectedJob || loading}>
      {loading ? 'Confirming...' : `Continue with "${selectedJob?.job_title || 'Select a job'}" →`}
    </button>
  </div>
)}

      {/* Step 3 */}
      {step === 3 && (
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🚀</div>
          <h2 style={{ fontWeight: 700, marginBottom: '8px' }}>Ready to Generate</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '14px' }}>
            Resume #{resumeId} and Job #{jobId} are ready.<br />
            Click below to run the gap engine and build your roadmap.
          </p>
          {error && <p className="error-msg" style={{ marginBottom: '16px' }}>{error}</p>}
          <button className="btn-primary" style={{ padding: '14px 40px', fontSize: '16px' }}
            onClick={generateStep} disabled={loading}>
            {loading ? 'Generating roadmap...' : '✨ Generate My Roadmap'}
          </button>
        </div>
      )}
    </div>
  )
}