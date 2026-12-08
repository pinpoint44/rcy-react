import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../../hooks/usePermissions'
import { useProjects } from '../projects/ProjectsContext'
import { useEvents, canSeeEvent } from './EventsContext'
import { useCanDecideEvents } from './useCanDecideEvents'
import { isAutoLocked, isDatePassed } from './eventRules'
import PageHeader from '../../components/PageHeader'
import StatusBadge from './StatusBadge'
import EventForm from './EventForm'
import EventRecord from './EventRecord'

const FILTERS = ['all', 'pending', 'approved', 'rejected', 'done']

export default function EventsPage() {
  const { user } = useAuth()
  const { can } = usePermissions()
  const { events, loading, error, addEvent, setStatus } = useEvents()
  const { projects } = useProjects()
  const { canDecide, waitingOnPresident } = useCanDecideEvents()
  const [searchParams, setSearchParams] = useSearchParams()

  const [showForm, setShowForm] = useState(false)
  const [filter, setFilter] = useState('all')
  const autoOpened = useRef(false)

  const canCreate = can('events:create')

  // Arriving from a project's "Plan an event" button: /events?project=ID
  const requestedId = searchParams.get('project')
  const requestedProject = projects.find(
    (p) => p.id === requestedId && p.status !== 'completed',
  )

  // Open the form once, as soon as the requested project is known.
  useEffect(() => {
    if (requestedProject && canCreate && !autoOpened.current) {
      autoOpened.current = true
      setShowForm(true)
    }
  }, [requestedProject, canCreate])

  // Completed projects are locked, so events can't be newly linked to them.
  const projectOptions = projects
    .filter((p) => p.status !== 'completed')
    .map((p) => ({ id: p.id, title: p.title }))

  const closeForm = () => {
    setShowForm(false)
    if (searchParams.get('project')) setSearchParams({}, { replace: true })
  }

  const visible = events
    .filter((e) => canSeeEvent(user, e))
    .filter((e) => filter === 'all' || e.status === filter)
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))

  const hasPending = visible.some((e) => e.status === 'pending')
  const covering = canDecide && user.role !== 'president'

  return (
    <div>
      <PageHeader
        title="Events"
        subtitle="Upcoming activities. New events need the President's approval."
      />

      <div className="space-y-4 px-6 pb-6">
        {error && (
          <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {waitingOnPresident && hasPending && (
          <div className="rounded border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
            Only the President can approve or reject events while they are available.
          </div>
        )}

        {covering && hasPending && (
          <div className="rounded border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
            The President is on leave or inactive, so you are covering approvals. Your name
            and role are recorded with each decision.
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded px-3 py-1 text-sm capitalize ${
                  filter === f
                    ? 'bg-red-700 text-white'
                    : 'bg-white shadow hover:bg-red-50'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {canCreate && !showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="rounded bg-red-700 px-4 py-2 text-white hover:bg-red-800"
            >
              + New event
            </button>
          )}
        </div>

        {showForm && (
          <EventForm
            projectOptions={projectOptions}
            initialValues={{
              title: '',
              date: '',
              time: '',
              location: '',
              description: '',
              projectId: requestedProject?.id ?? '',
            }}
            onSubmit={async (data) => {
              if (await addEvent(data)) closeForm()
            }}
            onCancel={closeForm}
          />
        )}

        {loading && <p className="text-gray-500">Loading events…</p>}
        {!loading && visible.length === 0 && (
          <p className="text-gray-500">No events to show.</p>
        )}

        {visible.map((event) => {
          const pastDue = event.status === 'pending' && isDatePassed(event)
          const linkedProject = projects.find((p) => p.id === event.projectId)

          return (
            <div key={event.id} className="rounded bg-white p-4 shadow">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold">
                  <Link
                    to={`/events/${event.id}`}
                    className="text-red-700 hover:underline"
                  >
                    {event.title}
                  </Link>
                </h2>
                <span className="flex items-center gap-2">
                  {isAutoLocked(event) && (
                    <span className="rounded bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-700">
                      Locked
                    </span>
                  )}
                  <StatusBadge status={event.status} />
                </span>
              </div>

              <p className="mt-1 text-sm text-gray-600">
                {format(parseISO(event.date), 'MMM d, yyyy')} at{' '}
                {format(parseISO(`${event.date}T${event.time}`), 'h:mm a')}
                {' · '}
                {event.location}
              </p>
              <p className="text-sm text-gray-500">Owner: {event.ownerName}</p>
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
              <EventRecord event={event} />

              {event.description && (
                <p className="mt-2 text-sm text-gray-700">{event.description}</p>
              )}

              {pastDue && (
                <p className="mt-2 text-xs text-gray-500">
                  This event's date has passed, so it can't be approved. The owner can edit
                  the date, or it can be rejected.
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Link
                  to={`/events/${event.id}`}
                  className="rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
                >
                  View details
                </Link>

                {event.status === 'pending' && canDecide && (
                  <>
                    <button
                      onClick={() => setStatus(event.id, 'approved')}
                      disabled={pastDue}
                      title={pastDue ? 'The date has passed. Edit it first, or reject.' : ''}
                      className="rounded bg-green-600 px-3 py-1 text-sm text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => setStatus(event.id, 'rejected')}
                      className="rounded bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}