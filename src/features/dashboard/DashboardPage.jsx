import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useEvents } from '../events/EventsContext'
import { useInventory } from '../inventory/InventoryContext'
import { SEED_MEMBERS } from '../members/membersData'
import { PERMISSIONS, ROLE_LABELS } from '../../lib/permissions'
import Can from '../../components/Can'
import PageHeader from '../../components/PageHeader'

export default function DashboardPage() {
  const { user } = useAuth()
  const { events } = useEvents()
  const { items, loans, bags, isLowStock } = useInventory()

  const pendingCount = events.filter((e) => e.status === 'pending').length
  const loansOut = loans.filter((l) => !l.returnedAt).length
  const lowStockCount = items.filter(isLowStock).length

  // Bags with their holder's name and how many items are inside.
  const bagRows = bags.map((bag) => ({
    id: bag.id,
    name: bag.name,
    holder: SEED_MEMBERS.find((m) => m.id === bag.assignedTo) ?? null,
    units: bag.contents.reduce((sum, c) => sum + c.quantity, 0),
  }))
  const assignedCount = bagRows.filter((b) => b.holder).length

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

        <Can permission="dashboard:bags">
          <div className="rounded bg-white p-4 shadow">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold">Who has which bag</h2>
                <p className="text-sm text-gray-500">
                  {assignedCount} of {bagRows.length} bags assigned
                </p>
              </div>
              <Link to="/inventory" className="text-sm text-red-700 underline">
                Open inventory
              </Link>
            </div>

            {bagRows.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">No bags yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-gray-100">
                {bagRows.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2"
                  >
                    <span className="text-sm font-medium">{row.name}</span>
                    <span className="flex items-center gap-2 text-sm">
                      <span className="text-gray-500">
                        {row.units} {row.units === 1 ? 'item' : 'items'}
                      </span>
                      {row.holder ? (
                        <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">
                          {row.holder.name}
                        </span>
                      ) : (
                        <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">
                          Unassigned
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Can>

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