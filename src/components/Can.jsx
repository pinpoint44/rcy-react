import { usePermissions } from '../hooks/usePermissions'

export default function Can({ permission, children }) {
  const { can } = usePermissions()
  return can(permission) ? children : null
}