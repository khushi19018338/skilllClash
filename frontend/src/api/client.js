import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8000',
  headers: { 'Content-Type': 'application/json' }
})

// ── Company ──────────────────────────────────────────────
export const createCompany = (data) => api.post('/company/', data)
export const getCompany    = (id)   => api.get(`/company/${id}`)
export const listCompanies = ()     => api.get('/company/')

// ── Users ─────────────────────────────────────────────────
export const createUser = (data) => api.post('/users/', data)
export const getUser    = (id)   => api.get(`/users/${id}`)

// ── Resume ────────────────────────────────────────────────
export const uploadResume = (formData) =>
  api.post('/resume/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
export const getResume      = (id)      => api.get(`/resume/${id}`)
export const getUserResumes = (userId)  => api.get(`/resume/user/${userId}`)

// ── Jobs ──────────────────────────────────────────────────
export const uploadJobText   = (data) => api.post('/job/upload-text', data)
export const uploadJobFile   = (formData) =>
  api.post('/job/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
export const getJob          = (id)        => api.get(`/job/${id}`)
export const getCompanyJobs  = (companyId) => api.get(`/job/company/${companyId}`)
export const deleteJob       = (id)        => api.delete(`/job/${id}`)

// ── Roadmap ───────────────────────────────────────────────
export const generateRoadmap  = (resumeId, jobId) =>
  api.post(`/roadmap/generate?resume_id=${resumeId}&job_id=${jobId}`)
export const getRoadmap       = (id)     => api.get(`/roadmap/${id}`)
export const getUserRoadmaps  = (userId) => api.get(`/roadmap/user/${userId}`)

// ── Auth ──────────────────────────────────────────────────
export const registerUser    = (data) => api.post('/users/register', data)
export const loginUser       = (data) => api.post('/users/login', data)
export const registerCompany = (data) => api.post('/company/register', data)
export const loginCompany    = (data) => api.post('/company/login', data)

export const getJobCandidates      = (jobId)     => api.get(`/job/${jobId}/candidates`)
export const getCompanyEmployees   = (companyId) => api.get(`/company/${companyId}/employees`)
export const getCompanyAnalytics   = (companyId) => api.get(`/analytics/company/${companyId}`)
export const getFullRoadmap        = (id)        => api.get(`/roadmap/${id}/full`)
export const sendChatMessage       = (data)      => api.post('/chat/analyze', data)

// ── Invites ───────────────────────────────────────────────
export const sendInvite         = (companyId, userId) => api.post(`/invites/send/${companyId}/${userId}`)
export const respondInvite      = (inviteId, action)  => api.post(`/invites/respond/${inviteId}?action=${action}`)
export const getUserInvites     = (userId)             => api.get(`/invites/user/${userId}`)
export const getCompanyInvites  = (companyId)          => api.get(`/invites/company/${companyId}`)
export const getPendingInvites  = (companyId)          => api.get(`/invites/company/${companyId}/pending`)
export const cancelInvite       = (inviteId)           => api.delete(`/invites/${inviteId}`)
export const listAllUsers       = ()                   => api.get('/users/')
export const getCoursesForRoadmap = (roadmapId) => api.get(`/courses/recommend/${roadmapId}`)
export const getAgentPlan         = (roadmapId) => api.post(`/courses/agent-plan/${roadmapId}`)