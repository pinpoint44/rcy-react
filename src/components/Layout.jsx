import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'
import { usePermissions } from '../hooks/usePermissions'
import { NAV_ITEMS } from '../app/navItems'
import { ROLE_LABELS } from '../lib/permissions'

export default function Layout() {
  const { user, logout } = useAuth()
  const { can } = usePermissions()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <aside className="flex w-56 flex-col bg-red-700 text-white">
        <div className="p-4 text-lg font-bold">RCY System</div>

        <nav className="flex-1 space-y-1 px-2">
          {NAV_ITEMS.filter((item) => can(item.permission)).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `block rounded px-3 py-2 ${
                  isActive ? 'bg-red-900' : 'hover:bg-red-600'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-red-500 p-4 text-sm">
          <div className="font-semibold">{user.name}</div>
          <div className="text-red-200">{ROLE_LABELS[user.role]}</div>
          <button
            onClick={handleLogout}
            className="mt-3 w-full rounded bg-white px-3 py-1 text-red-700 hover:bg-red-100"
          >
            Log out
          </button>
        </div>
      </aside>

      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}