import { BrowserRouter, Routes, Route, useParams } from 'react-router-dom'
import Navbar            from './components/Navbar'
import ProtectedRoute    from './auth/ProtectedRoute'
import Landing           from './pages/Landing'
import Login             from './pages/Login'
import Register          from './pages/Register'
import Analyze           from './pages/Analyze'
import RoadmapView       from './pages/RoadmapView'
import GapDashboard      from './pages/GapDashboard'
import CompanyDashboard  from './pages/CompanyDashboard'
import CompanyJobNew     from './pages/CompanyJobNew'
import EmployeeDashboard from './pages/EmployeeDashboard'
import CompanyNew        from './pages/CompanyNew'
import Unauthorized      from './pages/Unauthorized'
import JobDetail          from './pages/JobDetail'
import CompanyAnalytics   from './pages/CompanyAnalytics'
import CompanyEmployees   from './pages/CompanyEmployees'
import FullAnalysis       from './pages/FullAnalysis'
import CompanyUsers from './pages/CompanyUsers'
import EmployeeProfile from './pages/EmployeeProfile'
import AgentPlan from './pages/AgentPlan'

// wrapper to pass params into ProtectedRoute
function UserRoute({ children }) {
  const params = useParams()
  return (
    <ProtectedRoute role="user" ownerIdParam="id" params={params}>
      {children}
    </ProtectedRoute>
  )
}

function CompanyRoute({ children }) {
  const params = useParams()
  return (
    <ProtectedRoute role="company" ownerIdParam="id" params={params}>
      {children}
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        {/* Public */}
        <Route path="/"             element={<Landing />} />
        <Route path="/login"        element={<Login />} />
        <Route path="/register"     element={<Register />} />
        <Route path="/company/new"  element={<CompanyNew />} />
        <Route path="/unauthorized" element={<Unauthorized />} />
<Route path="/company/:id/users" element={<CompanyRoute><CompanyUsers /></CompanyRoute>} />
<Route path="/employee-profile/:id" element={<ProtectedRoute role="company"><EmployeeProfile /></ProtectedRoute>} />
<Route path="/agent/:id" element={<ProtectedRoute role="user"><AgentPlan /></ProtectedRoute>} />

        {/* Employee only */}
        <Route path="/employee/:id" element={<UserRoute><EmployeeDashboard /></UserRoute>} />
        <Route path="/analyze"      element={<ProtectedRoute role="user"><Analyze /></ProtectedRoute>} />
        <Route path="/roadmap/:id"  element={<ProtectedRoute role="user"><RoadmapView /></ProtectedRoute>} />
        <Route path="/gap/:id"      element={<ProtectedRoute role="user"><GapDashboard /></ProtectedRoute>} />

        {/* Company only */}
        <Route path="/company/:id"          element={<CompanyRoute><CompanyDashboard /></CompanyRoute>} />
        <Route path="/company/:id/jobs/new" element={<CompanyRoute><CompanyJobNew /></CompanyRoute>} />
     <Route path="/job/:id"                    element={<CompanyRoute><JobDetail /></CompanyRoute>} />
<Route path="/company/:id/analytics"      element={<CompanyRoute><CompanyAnalytics /></CompanyRoute>} />
<Route path="/company/:id/employees"      element={<CompanyRoute><CompanyEmployees /></CompanyRoute>} />
<Route path="/roadmap/:id/full"           element={<ProtectedRoute><FullAnalysis /></ProtectedRoute>} />
     
      </Routes>
    </BrowserRouter>
  )
}