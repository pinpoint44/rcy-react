import { useProjects } from '../projects/ProjectsContext'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { useAuth } from '../auth/AuthContext'
import { useMembers } from '../members/MembersContext'
import { usePermissions } from '../../hooks/usePermissions'
import { useEvents, canSeeEvent } from './EventsContext'
import { ATTENDANCE_OPTIONS } from './eventsData'
import { isLocked, isAutoLocked, isDatePassed } from './eventRules'
import StatusBadge from './StatusBadge'
import EventForm from './EventForm'
import EventRecord from './EventRecord'

const backButtonClass =
  'inline-flex items-center gap-1 rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:border-red-700 hover:bg-red-50 hover:text-red-700'

const fmtDate = (d) => format(parseISO(d), 'MMM d, yyyy')

export default function EventDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const { can } = usePermissions()
  const {
    events,
    loading,
    error,
    updateEvent,
    setStatus,
    reopenEvent,
    setMemberAttendance,
    markUnmarkedPresent,
    clearAttendance,
  } = useEvents()
  const { members } = useMembers()
  const { projects } = useProjects()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(false)

  const event = events.find((e) => e.id === id)

  if (!event && loading) {
    return <div className="p-6 text-gray-500">Loading…</div>
  }

  if (!event || !canSeeEvent(user, event)) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold">Event not found</h1>
        <p className="mt-2 text-gray-600">
          It may not exist, or you may not have access to it.
        </p>
        <Link
          to="/events"
          className="mt-3 inline-flex items-center gap-1 rounded bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
        >
          <span aria-hidden="true">←</span> Back to events
        </Link>
      </div>
    )
  }

  const attendance = event.attendance ?? {}
  // A project can be linked while it isn't completed. The event's current
// project stays in the list even if it has since been completed.
const linkedProject = projects.find((p) => p.id === event.projectId)
const projectOptions = projects
  .filter((p) => p.status !== 'completed' || p.id === event.projectId)
  .map((p) => ({
    id: p.id,
    title: p.status === 'completed' ? `${p.title} (completed)` : p.title,
  }))
  const isDone = event.status === 'done'
  const autoLocked = isAutoLocked(event)
  const locked = isLocked(event)
  const attendanceVisible = event.status === 'approved' || isDone
  const canEditAttendance =
    event.status === 'approved' && !locked && can('attendance:edit')
  const canEditDetails = !locked && can('events:edit')
  const pastDue = event.status === 'pending' && isDatePassed(event)

  const activeMembers = members.filter((m) => m.status === 'active')

  // Active members, plus inactive ones who already have a record.
  const roster = members
    .filter((m) => m.status === 'active' || attendance[m.id])
    .filter((m) => {
      const q = search.trim().toLowerCase()
      return !q || m.name.toLowerCase().includes(q) || m.grade.toLowerCase().includes(q)
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  const countOf = (status) =>
    Object.values(attendance).filter((s) => s === status).length
  const present = countOf('present')
  const late = countOf('late')
  const excused = countOf('excused')
  const absent = activeMembers.filter((m) => !attendance[m.id]).length

  const handleClear = () => {
    if (window.confirm('Clear all attendance for this event?')) {
      clearAttendance(event.id)
    }
  }

  return (
    <div className="p-6">
      <Link to="/events" className={backButtonClass}>
        <span aria-hidden="true">←</span> Back to events
      </Link>

      {error && (
        <div className="mt-3 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Details (or edit form) */}
      {editing ? (
        <div className="mt-3">
          <EventForm
            title={`Edit ${event.title}`}
            submitLabel={event.status === 'rejected' ? 'Save and resubmit' : 'Save changes'}
            projectOptions={projectOptions}
            initialValues={{
              title: event.title,
              date: event.date,
              time: event.time,
              location: event.location,
              description: event.description ?? '',
              projectId: event.projectId ?? '',
            }}
            onSubmit={async (data) => {
              if (await updateEvent(event.id, data)) setEditing(false)
            }}
            onCancel={() => setEditing(false)}
          />
        </div>
      ) : (
        <div className="mt-3 rounded bg-white p-4 shadow">
          <div className="flex items-start justify-between gap-2">
            <h1 className="text-2xl font-bold">{event.title}</h1>
            <span className="flex items-center gap-2">
              {autoLocked && (
                <span className="rounded bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-700">
                  Locked
                </span>
              )}
              <StatusBadge status={event.status} />
            </span>
          </div>

          <p className="mt-2 text-sm text-gray-600">
            {format(parseISO(event.date), 'EEEE, MMM d, yyyy')} at{' '}
            {format(parseISO(`${event.date}T${event.time}`), 'h:mm a')}
            {' · '}
            {event.location}
          </p>
          <p className="text-sm text-gray-500">Owner: {event.ownerName}</p>
          <EventRecord event={event} />
          {linkedProject && (
  <p className="text-sm text-gray-500">
    Project:{' '}
    <Link
      to={`/projects/${linkedProject.id}`}
      className="text-red-700 hover:underline"
    >
      {linkedProject.title}
    </Link>
  </p>
)}

          {event.description && (
            <p className="mt-3 text-sm text-gray-700">{event.description}</p>
          )}

          {event.status === 'rejected' && canEditDetails && (
            <p className="mt-3 text-sm text-gray-600">
              This event was rejected. Editing it will resubmit it for approval.
            </p>
          )}

          {pastDue && (
            <p className="mt-3 text-sm text-gray-600">
              This event's date has passed, so it can't be approved. Edit the date to a
              future one, or ask the President or an Admin to reject it.
            </p>
          )}

          {event.status === 'approved' &&
            !locked &&
            (can('events:edit') || can('attendance:edit')) && (
              <p className="mt-3 text-xs text-gray-500">
                Editing and attendance close after {fmtDate(event.locksOn)}.
              </p>
            )}

          <div className="mt-4 flex flex-wrap gap-2">
            {canEditDetails && (
              <button
                onClick={() => setEditing(true)}
                className="rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
              >
                {event.status === 'rejected' ? 'Edit and resubmit' : 'Edit event'}
              </button>
            )}

            {event.status === 'approved' && !locked && can('attendance:edit') && (
              <button
                onClick={() => {
                  if (
                    window.confirm(
                      'Mark this event as done? Attendance will be locked.',
                    )
                  ) {
                    setStatus(event.id, 'done')
                  }
                }}
                className="rounded bg-gray-700 px-3 py-1 text-sm text-white hover:bg-gray-800"
              >
                Mark as done
              </button>
            )}

            {locked && can('events:reopen') && (
              <button
                onClick={() => reopenEvent(event.id)}
                className="rounded border border-red-300 px-3 py-1 text-sm text-red-600 hover:bg-red-50"
              >
                Reopen event
              </button>
            )}
          </div>
        </div>
      )}

      {/* Attendance */}
      <div className="mt-4 rounded bg-white p-4 shadow">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-semibold">Attendance</h2>
            {attendanceVisible && (
              <p className="text-sm text-gray-500">
                {present} present · {late} late · {excused} excused · {absent} absent
              </p>
            )}
          </div>

          {canEditAttendance && (
            <div className="flex gap-2">
              <button
                onClick={() => markUnmarkedPresent(event.id)}
                className="rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
              >
                Mark unmarked as present
              </button>
              <button
                onClick={handleClear}
                disabled={Object.keys(attendance).length === 0}
                className="rounded border border-red-300 px-3 py-1 text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {!attendanceVisible && (
          <p className="mt-3 text-sm text-gray-500">
            Attendance opens once this event is approved.
          </p>
        )}

        {isDone && (
          <p className="mt-3 rounded bg-gray-100 p-2 text-sm text-gray-700">
            This event is done, so attendance is locked.
            {can('events:reopen') && ' Reopen the event to make corrections.'}
          </p>
        )}

        {autoLocked && (
          <p className="mt-3 rounded bg-gray-100 p-2 text-sm text-gray-700">
            This event locked automatically after {fmtDate(event.locksOn)}, so attendance
            can't be changed.
            {can('events:reopen') && ' Reopen the event to make corrections.'}
          </p>
        )}

        {attendanceVisible && (
          <>
            {event.status === 'approved' && !locked && !canEditAttendance && (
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
                  const current = attendance[m.id] ?? 'absent'
                  const currentOption = ATTENDANCE_OPTIONS.find((o) => o.key === current)

                  return (
                    <li
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2"
                    >
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">{m.name}</span>
                        <span className="text-sm text-gray-500">{m.grade}</span>
                        {m.status === 'inactive' && (
                          <span className="rounded bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-700">
                            Inactive
                          </span>
                        )}
                      </span>

                      {canEditAttendance ? (
                        <span className="flex gap-1">
                          {ATTENDANCE_OPTIONS.map((opt) => (
                            <button
                              key={opt.key}
                              onClick={() =>
                                setMemberAttendance(
                                  event.id,
                                  m.id,
                                  opt.key === 'absent' ? null : opt.key,
                                )
                              }
                              className={`rounded px-2 py-1 text-xs font-semibold ${
                                current === opt.key
                                  ? opt.active
                                  : 'border border-gray-300 bg-white text-gray-600 hover:bg-gray-100'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </span>
                      ) : (
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-semibold ${currentOption.badge}`}
                        >
                          {currentOption.label}
                        </span>
                      )}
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