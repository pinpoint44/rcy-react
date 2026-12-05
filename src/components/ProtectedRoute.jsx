import { Navigate } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'
import { usePermissions } from '../hooks/usePermissions'

export default function ProtectedRoute({ permission, children }) {
  const { user, loading } = useAuth()
  const { can } = usePermissions()

  if (loading) {
    return <div className="p-6 text-gray-500">Loading…</div>
  }

  if (!user) return <Navigate to="/login" replace />

  if (permission && !can(permission)) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold text-red-600">No access</h1>
        <p className="mt-2 text-gray-600">
          Your role doesn't have permission to view this page.
        </p>
      </div>
    )
  }

  return children
}