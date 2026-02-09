import { Navigate, useLocation } from 'react-router-dom'
import { getUser } from '../utils/mockAuth'

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const user = getUser()
  const location = useLocation()

  if (!user) {
    return <Navigate to="/auth/login" replace state={{ from: location }} />
  }

  if (requireAdmin && user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />
  }

  return children
}
