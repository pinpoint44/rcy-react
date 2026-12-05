import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useEvents } from '../events/EventsContext'
import { useInventory } from '../inventory/InventoryContext'
import { PERMISSIONS, ROLE_LABELS } from '../../lib/permissions'
import Can from '../../components/Can'
import PageHeader from '../../components/PageHeader'

export default function DashboardPage() {
  const { user } = useAuth()
  const { events } = useEvents()
  const { items, loans, isLowStock } = useInventory()

  const pendingCount = events.filter((e) => e.status === 'pending').length
  const loansOut = loans.filter((l) => !l.returnedAt).length
  const lowStockCount = items.filter(isLowStock).length

  return (
    <div>
      <PageHeader
        title={`Welcome, ${user.name}`}
        subtitle={`You are logged in as ${ROLE_LABELS[user.role]}`}
      />

      <div className="space-y-4 px-6 pb-6">
        <div className="grid grid-cols-2 gap-4">
          <Link to="/inventory" className="rounded bg-white p-4 shadow hover:bg-red-50">
            <p className="text-sm text-gray-500">Loans currently out</p>
            <p className="text-2xl font-bold text-red-700">{loansOut}</p>
          </Link>
          <Link to="/inventory" className="rounded bg-white p-4 shadow hover:bg-red-50">
            <p className="text-sm text-gray-500">Low-stock items</p>
            <p className="text-2xl font-bold text-red-700">{lowStockCount}</p>
          </Link>
        </div>

        <Can permission="announcements:post">
          <div className="rounded bg-white p-4 shadow">
            <h2 className="font-semibold">Post an announcement</h2>
            <p className="text-sm text-gray-600">
              You can see this because your role has announcements:post.
            </p>
          </div>
        </Can>

        <Can permission="events:approve">
          <div className="rounded bg-white p-4 shadow">
            <h2 className="font-semibold">Events waiting for approval</h2>
            <p className="mt-1 text-2xl font-bold text-red-700">{pendingCount}</p>
            <Link to="/events" className="text-sm text-red-700 underline">
              Review events
            </Link>
          </div>
        </Can>

        <div className="rounded bg-white p-4 shadow">
          <h2 className="font-semibold">Your permissions (for testing)</h2>
          <ul className="mt-2 list-inside list-disc text-sm text-gray-700">
            {PERMISSIONS[user.role].map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}