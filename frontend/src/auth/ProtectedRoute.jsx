import { Navigate } from 'react-router-dom'
import { getAuth } from './auth'

export default function ProtectedRoute({ children, role, ownerIdParam, params }) {
  const auth = getAuth()

  // not logged in at all
  if (!auth) return <Navigate to="/login" replace />

  // wrong role
  if (role && auth.role !== role) return <Navigate to="/unauthorized" replace />

  // right role but wrong ID (e.g. user trying to see another user's profile)
  if (ownerIdParam && auth.id !== parseInt(params[ownerIdParam])) {
    return <Navigate to="/unauthorized" replace />
  }

  return children
}