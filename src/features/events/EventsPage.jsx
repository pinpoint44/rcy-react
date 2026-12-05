import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../../hooks/usePermissions'
import { useProjects } from '../projects/ProjectsContext'
import { useEvents, canSeeEvent } from './EventsContext'
import Can from '../../components/Can'
import PageHeader from '../../components/PageHeader'
import StatusBadge from './StatusBadge'
import EventForm from './EventForm'

const FILTERS = ['all', 'pending', 'approved', 'rejected', 'done']

export default function EventsPage() {
  const { user } = useAuth()
  const { can } = usePermissions()
  const { events, addEvent, setStatus } = useEvents()
  const { projects } = useProjects()
  const [searchParams, setSearchParams] = useSearchParams()

  // Arriving from a project's "Plan an event" button: /events?project=ID
  const requestedProject = projects.find(
    (p) => p.id === searchParams.get('project') && p.status !== 'completed',
  )

  const [showForm, setShowForm] = useState(
    () => Boolean(requestedProject) && can('events:create'),
  )
  const [filter, setFilter] = useState('all')

  // Completed projects are locked, so events can't be linked to them.
  const projectOptions = projects
    .filter((p) => p.status !== 'completed')
    .map((p) => ({ id: p.id, title: p.title }))

  const visible = events
    .filter((e) => canSeeEvent(user, e))
    .filter((e) => filter === 'all' || e.status === filter)
    .sort((a, b) => a.date.localeCompare(b.date))

  const closeForm = () => {
    setShowForm(false)
    if (searchParams.get('project')) setSearchParams({}, { replace: true })
  }

  const handleCreate = (data) => {
    addEvent(data, user)
    closeForm()
  }

  return (
    <div>
      <PageHeader
        title="Events"
        subtitle="Upcoming activities. New events need the President's approval."
      />

      <div className="space-y-4 px-6 pb-6">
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

          <Can permission="events:create">
            {!showForm && (
              <button
                onClick={() => setShowForm(true)}
                className="rounded bg-red-700 px-4 py-2 text-white hover:bg-red-800"
              >
                + New event
              </button>
            )}
          </Can>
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
            onSubmit={handleCreate}
            onCancel={closeForm}
          />
        )}

        {visible.length === 0 && (
          <p className="text-gray-500">No events to show.</p>
        )}

        {visible.map((event) => {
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
                <StatusBadge status={event.status} />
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

              {event.description && (
                <p className="mt-2 text-sm text-gray-700">{event.description}</p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Link
                  to={`/events/${event.id}`}
                  className="rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
                >
                  View details
                </Link>

                {event.status === 'pending' && (
                  <Can permission="events:approve">
                    <button
                      onClick={() => setStatus(event.id, 'approved')}
                      className="rounded bg-green-600 px-3 py-1 text-sm text-white hover:bg-green-700"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => setStatus(event.id, 'rejected')}
                      className="rounded bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
                    >
                      Reject
                    </button>
                  </Can>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}