import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { useAuth } from '../auth/AuthContext'
import { useMembers } from '../members/MembersContext'
import { usePermissions } from '../../hooks/usePermissions'
import { useEvents, canSeeEvent } from './EventsContext'
import StatusBadge from './StatusBadge'

export default function EventDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const { can } = usePermissions()
  const { events, setStatus, setAttendees, toggleAttendee } = useEvents()
  const { members } = useMembers()
  const [search, setSearch] = useState('')

  const event = events.find((e) => e.id === id)

  if (!event || !canSeeEvent(user, event)) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold">Event not found</h1>
        <p className="mt-2 text-gray-600">
          It may not exist, or you may not have access to it.
        </p>
        <Link to="/events" className="mt-3 inline-block text-red-700 underline">
          Back to events
        </Link>
      </div>
    )
  }

  const attendees = event.attendees ?? []
  const attendanceOpen = event.status === 'approved' || event.status === 'done'
  const canEditAttendance = attendanceOpen && can('attendance:edit')

  const activeMembers = members.filter((m) => m.status === 'active')

  // Active members, plus inactive ones who were already marked present.
  const roster = members
    .filter((m) => m.status === 'active' || attendees.includes(m.id))
    .filter((m) => {
      const q = search.trim().toLowerCase()
      return !q || m.name.toLowerCase().includes(q) || m.grade.toLowerCase().includes(q)
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  const markAllPresent = () => {
    const merged = new Set([...attendees, ...activeMembers.map((m) => m.id)])
    setAttendees(event.id, [...merged])
  }

  const clearAll = () => {
    if (window.confirm('Clear all attendance for this event?')) {
      setAttendees(event.id, [])
    }
  }

  const presentActive = activeMembers.filter((m) => attendees.includes(m.id)).length

  return (
    <div className="p-6">
      <Link to="/events" className="text-sm text-red-700 underline">
        ← Back to events
      </Link>

      {/* Details */}
      <div className="mt-3 rounded bg-white p-4 shadow">
        <div className="flex items-start justify-between gap-2">
          <h1 className="text-2xl font-bold">{event.title}</h1>
          <StatusBadge status={event.status} />
        </div>

        <p className="mt-2 text-sm text-gray-600">
          {format(parseISO(event.date), 'EEEE, MMM d, yyyy')} at{' '}
          {format(parseISO(`${event.date}T${event.time}`), 'h:mm a')}
          {' · '}
          {event.location}
        </p>
        <p className="text-sm text-gray-500">Owner: {event.ownerName}</p>

        {event.description && (
          <p className="mt-3 text-sm text-gray-700">{event.description}</p>
        )}

        {event.status === 'approved' && can('attendance:edit') && (
          <button
            onClick={() => setStatus(event.id, 'done')}
            className="mt-4 rounded bg-gray-700 px-3 py-1 text-sm text-white hover:bg-gray-800"
          >
            Mark as done
          </button>
        )}
      </div>

      {/* Attendance */}
      <div className="mt-4 rounded bg-white p-4 shadow">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-semibold">Attendance</h2>
            {attendanceOpen && (
              <p className="text-sm text-gray-500">
                {attendees.length} present · {presentActive} of {activeMembers.length} active
                members
              </p>
            )}
          </div>

          {canEditAttendance && (
            <div className="flex gap-2">
              <button
                onClick={markAllPresent}
                className="rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
              >
                Mark all present
              </button>
              <button
                onClick={clearAll}
                disabled={attendees.length === 0}
                className="rounded border border-red-300 px-3 py-1 text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {!attendanceOpen && (
          <p className="mt-3 text-sm text-gray-500">
            Attendance opens once this event is approved.
          </p>
        )}

        {attendanceOpen && (
          <>
            {!canEditAttendance && (
              <p className="mt-2 text-xs text-gray-500">View only.</p>
            )}

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or grade…"
              className="mt-3 w-full rounded border border-gray-300 px-3 py-1 text-sm"
            />

            {roster.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">No members to show.</p>
            ) : (
              <ul className="mt-3 divide-y divide-gray-100">
                {roster.map((m) => {
                  const present = attendees.includes(m.id)
                  return (
                    <li key={m.id}>
                      <label
                        className={`flex items-center justify-between gap-3 py-2 ${
                          canEditAttendance ? 'cursor-pointer' : ''
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={present}
                            disabled={!canEditAttendance}
                            onChange={() => toggleAttendee(event.id, m.id)}
                            className="h-4 w-4 accent-red-700"
                          />
                          <span className="text-sm font-medium">{m.name}</span>
                          <span className="text-sm text-gray-500">{m.grade}</span>
                          {m.status === 'inactive' && (
                            <span className="rounded bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-700">
                              Inactive
                            </span>
                          )}
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            present ? 'text-green-700' : 'text-gray-400'
                          }`}
                        >
                          {present ? 'Present' : 'Absent'}
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  )
}