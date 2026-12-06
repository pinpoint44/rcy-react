import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { useMembers } from './MembersContext'
import { useInventory } from '../inventory/InventoryContext'
import Can from '../../components/Can'
import PageHeader from '../../components/PageHeader'
import MemberForm from './MemberForm'

const FILTERS = ['active', 'inactive', 'all']

export default function MembersPage() {
  const { members, loading, error, addMember, updateMember, setActive, deleteMember } =
    useMembers()
  const { bags } = useInventory()

  const [filter, setFilter] = useState('active')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const activeCount = members.filter((m) => m.status === 'active').length

  const visible = members
    .filter((m) => filter === 'all' || m.status === filter)
    .filter((m) => {
      const q = search.trim().toLowerCase()
      return !q || m.name.toLowerCase().includes(q) || m.grade.toLowerCase().includes(q)
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div>
      <PageHeader
        title="Members"
        subtitle={`${activeCount} active ${activeCount === 1 ? 'member' : 'members'}`}
      />

      <div className="space-y-4 px-6 pb-6">
        {error && (
          <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`rounded px-3 py-1 text-sm capitalize ${
                    filter === f ? 'bg-red-700 text-white' : 'bg-white shadow hover:bg-red-50'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or grade…"
              className="rounded border border-gray-300 px-3 py-1 text-sm"
            />
          </div>

          <Can permission="members:edit">
            {!showForm && (
              <button
                onClick={() => setShowForm(true)}
                className="rounded bg-red-700 px-4 py-2 text-white hover:bg-red-800"
              >
                + Add member
              </button>
            )}
          </Can>
        </div>

        {showForm && (
          <MemberForm
            onSubmit={async (data) => {
              if (await addMember(data)) setShowForm(false)
            }}
            onCancel={() => setShowForm(false)}
          />
        )}

        {loading && <p className="text-gray-500">Loading members…</p>}
        {!loading && visible.length === 0 && (
          <p className="text-gray-500">No members to show.</p>
        )}

        {visible.map((member) => {
          if (editingId === member.id) {
            return (
              <MemberForm
                key={member.id}
                title={`Edit ${member.name}`}
                submitLabel="Save changes"
                initialValues={{
                  name: member.name,
                  grade: member.grade,
                  contact: member.contact,
                  joinedAt: member.joinedAt,
                }}
                onSubmit={async (data) => {
                  if (await updateMember(member.id, data)) setEditingId(null)
                }}
                onCancel={() => setEditingId(null)}
              />
            )
          }

          const heldBag = bags.find((b) => b.assignedTo === member.id)
          const isActive = member.status === 'active'

          return (
            <div key={member.id} className="rounded bg-white p-4 shadow">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold">{member.name}</h2>
                  <p className="text-sm text-gray-500">
                    {member.grade} · Joined {format(parseISO(member.joinedAt), 'MMM d, yyyy')}
                  </p>
                  {member.contact && (
                    <p className="text-sm text-gray-500">Contact: {member.contact}</p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-1">
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-semibold ${
                      isActive ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    {isActive ? 'Active' : 'Inactive'}
                  </span>
                  {heldBag && (
                    <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">
                      Holds {heldBag.name}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <Can permission="members:edit">
                  <button
                    onClick={() => setEditingId(member.id)}
                    className="rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
                  >
                    Edit
                  </button>

                  {isActive ? (
                    <button
                      onClick={() => setActive(member.id, false)}
                      disabled={Boolean(heldBag)}
                      title={heldBag ? 'Unassign their bag first' : ''}
                      className="rounded border border-red-300 px-3 py-1 text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Deactivate
                    </button>
                  ) : (
                    <button
                      onClick={() => setActive(member.id, true)}
                      className="rounded border border-green-600 px-3 py-1 text-sm text-green-700 hover:bg-green-50"
                    >
                      Reactivate
                    </button>
                  )}
                </Can>

                <Can permission="members:delete">
                  {confirmDeleteId !== member.id && (
                    <button
                      onClick={() => setConfirmDeleteId(member.id)}
                      disabled={Boolean(heldBag)}
                      title={heldBag ? 'Unassign their bag first' : ''}
                      className="rounded border border-red-300 px-3 py-1 text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Delete
                    </button>
                  )}
                </Can>
              </div>

              <Can permission="members:edit">
                {isActive && heldBag && (
                  <p className="mt-2 text-xs text-gray-500">
                    Holds {heldBag.name}. Unassign the bag in Inventory before deactivating or
                    deleting.
                  </p>
                )}
              </Can>

              <Can permission="members:delete">
                {confirmDeleteId === member.id && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded border border-red-200 bg-red-50 p-3">
                    <span className="text-sm text-red-800">
                      Delete {member.name}? This can't be undone. If they have any history,
                      deactivate them instead.
                    </span>
                    <button
                      onClick={async () => {
                        await deleteMember(member.id)
                        setConfirmDeleteId(null)
                      }}
                      className="rounded bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
                    >
                      Yes, delete
                    </button>
                    <button
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded border border-gray-300 bg-white px-3 py-1 text-sm hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </Can>
            </div>
          )
        })}
      </div>
    </div>
  )
}