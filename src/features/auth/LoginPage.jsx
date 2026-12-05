import { useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { DEMO_USERS } from './users'
import { ROLE_LABELS } from '../../lib/permissions'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleLogin = (id) => {
    login(id)
    navigate('/')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow">
        <h1 className="text-2xl font-bold text-red-700">RCY System</h1>
        <p className="mt-1 text-sm text-gray-600">
          Demo mode: pick a role to log in as.
        </p>

        <div className="mt-4 space-y-2">
          {DEMO_USERS.map((u) => (
            <button
              key={u.id}
              onClick={() => handleLogin(u.id)}
              className="w-full rounded border border-gray-300 px-4 py-2 text-left hover:bg-red-50"
            >
              <span className="font-semibold">{ROLE_LABELS[u.role]}</span>
              <span className="ml-2 text-sm text-gray-500">{u.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}