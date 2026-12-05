import { useAuth } from '../features/auth/AuthContext'
import { can } from '../lib/permissions'

export function usePermissions() {
  const { user } = useAuth()
  return {
    can: (permission) => (user ? can(user.role, permission) : false),
  }
}