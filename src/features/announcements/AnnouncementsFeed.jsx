import { useState } from 'react'
import { format, formatDistanceToNow, parseISO } from 'date-fns'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../../hooks/usePermissions'
import { ROLE_LABELS } from '../../lib/permissions'
import { useAnnouncements, canModify } from './AnnouncementsContext'
import AnnouncementForm from './AnnouncementForm'

const PREVIEW_COUNT = 5

export default function AnnouncementsFeed() {
  const { user } = useAuth()
  const { can } = usePermissions()
  const {
    announcements,
    loading,
    error,
    addAnnouncement,
    updateAnnouncement,
    removeAnnouncement,
    togglePin,
  } = useAnnouncements()

  const [showForm, setShowForm] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  // Only Admin edits text. The database enforces this too.
  const canEditText = can('announcements:manage')

  // Pinned first, then newest first.
  const sorted = [...announcements].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return b.createdAt.localeCompare(a.createdAt)
  })

  const visible = showAll ? sorted : sorted.slice(0, PREVIEW_COUNT)
  const hiddenCount = sorted.length - visible.length

  return (
    <div className="rounded bg-white p-4 shadow">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Announcements</h2>

        {can('announcements:post') && !showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="rounded bg-red-700 px-3 py-1 text-sm text-white hover:bg-red-800"
          >
            + Post announcement
          </button>
        )}
      </div>

      {error && (
        <div className="mt-3 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {showForm && (
        <div className="mt-3">
          <AnnouncementForm
            onSubmit={async (data) => {
              if (await addAnnouncement(data)) setShowForm(false)
            }}
            onCancel={() => setShowForm(false)}
          />
        </div>
      )}

      {loading && <p className="mt-3 text-sm text-gray-500">Loading announcements…</p>}
      {!loading && sorted.length === 0 && (
        <p className="mt-3 text-sm text-gray-500">No announcements yet.</p>
      )}

      <ul className="mt-3 space-y-3">
        {visible.map((a) => {
          if (editingId === a.id && canEditText) {
            return (
              <li key={a.id}>
                <AnnouncementForm
                  heading="Edit announcement"
                  submitLabel="Save changes"
                  initialValues={{ title: a.title, body: a.body, pinned: a.pinned }}
                  onSubmit={async (data) => {
                    if (await updateAnnouncement(a.id, data)) setEditingId(null)
                  }}
                  onCancel={() => setEditingId(null)}
                />
              </li>
            )
          }

          const mine = canModify(user, a)

          return (
            <li
              key={a.id}
              className={`rounded border p-3 ${
                a.pinned ? 'border-red-200 bg-red-50' : 'border-gray-200'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="font-semibold">{a.title}</h3>
                {a.pinned && (
                  <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">
                    Pinned
                  </span>
                )}
              </div>

              <p className="mt-1 whitespace-pre-line text-sm text-gray-700">{a.body}</p>

              <p
                className="mt-2 text-xs text-gray-500"
                title={format(parseISO(a.createdAt), 'MMM d, yyyy h:mm a')}
              >
                {a.authorName} ({ROLE_LABELS[a.authorRole]}) ·{' '}
                {formatDistanceToNow(parseISO(a.createdAt), { addSuffix: true })}
              </p>

              {a.editedAt && (
                <p
                  className="text-xs italic text-gray-500"
                  title={format(parseISO(a.editedAt), 'MMM d, yyyy h:mm a')}
                >
                  Edited by {a.editedByName} ·{' '}
                  {formatDistanceToNow(parseISO(a.editedAt), { addSuffix: true })}
                </p>
              )}

              {(mine || canEditText) && confirmDeleteId !== a.id && (
                <div className="mt-2 flex gap-2">
                  {canEditText && (
                    <button
                      onClick={() => setEditingId(a.id)}
                      className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-100"
                    >
                      Edit
                    </button>
                  )}
                  {mine && (
                    <>
                      <button
                        onClick={() => togglePin(a.id)}
                        className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-100"
                      >
                        {a.pinned ? 'Unpin' : 'Pin'}
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(a.id)}
                        className="rounded border border-red-300 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              )}

              {confirmDeleteId === a.id && (
                <div className="mt-2 flex flex-wrap items-center gap-2 rounded border border-red-200 bg-red-50 p-2">
                  <span className="text-sm text-red-800">
                    Delete this announcement? This can't be undone.
                  </span>
                  <button
                    onClick={async () => {
                      await removeAnnouncement(a.id)
                      setConfirmDeleteId(null)
                    }}
                    className="rounded bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-700"
                  >
                    Yes, delete
                  </button>
                  <button
                    onClick={() => setConfirmDeleteId(null)}
                    className="rounded border border-gray-300 bg-white px-2 py-1 text-xs hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {hiddenCount > 0 && (
        <button
          onClick={() => setShowAll(true)}
          className="mt-3 text-sm text-red-700 underline"
        >
          Show all ({sorted.length})
        </button>
      )}
      {showAll && sorted.length > PREVIEW_COUNT && (
        <button
          onClick={() => setShowAll(false)}
          className="mt-3 text-sm text-red-700 underline"
        >
          Show fewer
        </button>
      )}
    </div>
  )
}