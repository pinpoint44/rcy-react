import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import Can from '../../components/Can'
import PageHeader from '../../components/PageHeader'
import { useProjects } from './ProjectsContext'
import { PROJECT_STATUSES, isOverdue } from './projectsData'
import ProjectForm from './ProjectForm'
import ProjectProgress from './ProjectProgress'

const FILTERS = [{ key: 'all', label: 'All' }, ...PROJECT_STATUSES]
const fmt = (d) => format(parseISO(d), 'MMM d, yyyy')

export default function ProjectsPage() {
  const { projects, loading, error, addProject } = useProjects()
  const navigate = useNavigate()
  const [filter, setFilter] = useState('all')
  const [showForm, setShowForm] = useState(false)

  const visible = projects
    .filter((p) => filter === 'all' || p.status === filter)
    .sort((a, b) => {
      // Completed last, then by end date.
      if ((a.status === 'completed') !== (b.status === 'completed')) {
        return a.status === 'completed' ? 1 : -1
      }
      return a.endDate.localeCompare(b.endDate)
    })

  const handleCreate = async (data) => {
    const id = await addProject(data)
    if (id) {
      setShowForm(false)
      navigate(`/projects/${id}`)
    }
  }

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle="Project Steering's workspace: teams, tasks, and progress."
      />

      <div className="space-y-4 px-6 pb-6">
        {error && (
          <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`rounded px-3 py-1 text-sm ${
                  filter === f.key ? 'bg-red-700 text-white' : 'bg-white shadow hover:bg-red-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <Can permission="projects:edit">
            {!showForm && (
              <button
                onClick={() => setShowForm(true)}
                className="rounded bg-red-700 px-4 py-2 text-white hover:bg-red-800"
              >
                + New project
              </button>
            )}
          </Can>
        </div>

        {showForm && (
          <ProjectForm onSubmit={handleCreate} onCancel={() => setShowForm(false)} />
        )}

        {loading && <p className="text-gray-500">Loading projects…</p>}
        {!loading && visible.length === 0 && (
          <p className="text-gray-500">No projects to show.</p>
        )}

        {visible.map((project) => {
          const status = PROJECT_STATUSES.find((s) => s.key === project.status)
          const overdueCount =
            project.status === 'completed' ? 0 : project.tasks.filter(isOverdue).length

          return (
            <div key={project.id} className="rounded bg-white p-4 shadow">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-semibold">
                  <Link
                    to={`/projects/${project.id}`}
                    className="text-red-700 hover:underline"
                  >
                    {project.title}
                  </Link>
                </h2>
                <span className="flex items-center gap-2">
                  {overdueCount > 0 && (
                    <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">
                      {overdueCount} overdue
                    </span>
                  )}
                  <span className={`rounded px-2 py-0.5 text-xs font-semibold ${status.badge}`}>
                    {status.label}
                  </span>
                </span>
              </div>

              <p className="mt-1 text-sm text-gray-600">
                {fmt(project.startDate)} – {fmt(project.endDate)} · Team of{' '}
                {project.memberIds.length}
              </p>
              <p className="text-sm text-gray-500">Owner: {project.ownerName}</p>

              {project.description && (
                <p className="mt-2 text-sm text-gray-700">{project.description}</p>
              )}

              <div className="mt-3">
                <ProjectProgress project={project} />
              </div>

              <Link
                to={`/projects/${project.id}`}
                className="mt-3 inline-block rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
              >
                View project
              </Link>
            </div>
          )
        })}
      </div>
    </div>
  )
}