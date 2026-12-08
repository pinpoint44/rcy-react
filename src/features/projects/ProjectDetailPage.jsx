import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../../hooks/usePermissions'
import { useMembers } from '../members/MembersContext'
import { useEvents, canSeeEvent } from '../events/EventsContext'
import StatusBadge from '../events/StatusBadge'
import { useProjects } from './ProjectsContext'
import { PROJECT_STATUSES, TASK_STATUSES, isOverdue } from './projectsData'
import ProjectForm from './ProjectForm'
import ProjectProgress from './ProjectProgress'
import ProjectReportSection from './ProjectReportSection'
import TaskForm from './TaskForm'

const fmt = (d) => format(parseISO(d), 'MMM d, yyyy')

const backButtonClass =
  'inline-flex items-center gap-1 rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:border-red-700 hover:bg-red-50 hover:text-red-700'

export default function ProjectDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { can } = usePermissions()
  const {
    projects,
    loading,
    error,
    updateProject,
    setProjectStatus,
    reopenProject,
    deleteProject,
    addMember,
    removeMember,
    addTask,
    updateTask,
    setTaskStatus,
    deleteTask,
  } = useProjects()
  const { members } = useMembers()
  const { events } = useEvents()
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [editingTaskId, setEditingTaskId] = useState(null)
  const [confirmTaskDeleteId, setConfirmTaskDeleteId] = useState(null)
  const [memberToAdd, setMemberToAdd] = useState('')

  const project = projects.find((p) => p.id === id)

  if (!project && loading) {
  return <div className="p-6 text-gray-500">Loading…</div>
}

  if (!project) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold">Project not found</h1>
        <p className="mt-2 text-gray-600">It may have been deleted.</p>
        <Link
          to="/projects"
          className="mt-3 inline-flex items-center gap-1 rounded bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
        >
          <span aria-hidden="true">←</span> Back to projects
        </Link>
      </div>
    )
  }

  const locked = project.status === 'completed'
  const canEdit = can('projects:edit') && !locked
  const canDelete = can('projects:manage')
  const canReopen = locked && can('projects:reopen')
  const canPlanEvent = can('events:create') && !locked
  const hasReport = Boolean(project.report)

  const status = PROJECT_STATUSES.find((s) => s.key === project.status)
  const team = project.memberIds
    .map((mid) => members.find((m) => m.id === mid))
    .filter(Boolean)
  const availableToAdd = members.filter(
    (m) => m.status === 'active' && !project.memberIds.includes(m.id),
  )
  const nameOf = (mid) => members.find((m) => m.id === mid)?.name ?? null

  // Only events this person is allowed to see (pending ones can be hidden).
  const linkedEvents = events
    .filter((e) => e.projectId === project.id && canSeeEvent(user, e))
    .sort((a, b) => a.date.localeCompare(b.date))

  const sortedTasks = [...project.tasks].sort((a, b) => {
    if ((a.status === 'done') !== (b.status === 'done')) return a.status === 'done' ? 1 : -1
    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate)
    if (a.dueDate) return -1
    if (b.dueDate) return 1
    return 0
  })

  const allDone =
    project.tasks.length > 0 && project.tasks.every((t) => t.status === 'done')

  // Completing locks the project, so ask first. The report must exist.
  const requestStatus = (next) => {
    if (next === 'completed') {
      if (!hasReport) return
      const open = project.tasks.filter((t) => t.status !== 'done').length
      const warning =
        open > 0 ? ` ${open} task${open === 1 ? ' is' : 's are'} not done yet.` : ''
      if (!window.confirm(`Mark this project as completed? It will be locked.${warning}`)) {
        return
      }
    }
    setProjectStatus(project.id, next)
  }

  const handleDelete = async () => {
  if (await deleteProject(project.id)) navigate('/projects')
}

  return (
    <div className="p-6">
      <Link to="/projects" className={backButtonClass}>
        <span aria-hidden="true">←</span> Back to projects
      </Link>

{error && (
  <div className="mt-3 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
    {error}
  </div>
)}

      {/* Details (or edit form) */}
      {editing ? (
        <div className="mt-3">
          <ProjectForm
            title={`Edit ${project.title}`}
            submitLabel="Save changes"
            initialValues={{
              title: project.title,
              description: project.description ?? '',
              startDate: project.startDate,
              endDate: project.endDate,
            }}
            onSubmit={async (data) => {
  if (await updateProject(project.id, data)) setEditing(false)
}}
            onCancel={() => setEditing(false)}
          />
        </div>
      ) : (
        <div className="mt-3 rounded bg-white p-4 shadow">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h1 className="text-2xl font-bold">{project.title}</h1>

            {canEdit ? (
              <select
                value={project.status}
                onChange={(e) => requestStatus(e.target.value)}
                className="rounded border border-gray-300 px-2 py-1 text-sm"
              >
                {PROJECT_STATUSES.map((s) => (
                  <option
                    key={s.key}
                    value={s.key}
                    disabled={s.key === 'completed' && !hasReport}
                  >
                    {s.key === 'completed' && !hasReport
                      ? 'Completed (report required)'
                      : s.label}
                  </option>
                ))}
              </select>
            ) : (
              <span className={`rounded px-2 py-0.5 text-xs font-semibold ${status.badge}`}>
                {status.label}
              </span>
            )}
          </div>

          <p className="mt-2 text-sm text-gray-600">
            {fmt(project.startDate)} – {fmt(project.endDate)}
          </p>
          <p className="text-sm text-gray-500">Owner: {project.ownerName}</p>

          {project.description && (
            <p className="mt-3 text-sm text-gray-700">{project.description}</p>
          )}

          <div className="mt-4">
            <ProjectProgress project={project} />
          </div>

          {locked && (
            <p className="mt-3 rounded bg-gray-100 p-2 text-sm text-gray-700">
              This project is completed, so it is locked.
              {canReopen && ' Reopen it to make changes.'}
            </p>
          )}

          {can('projects:edit') && allDone && !locked && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded border border-green-200 bg-green-50 p-2">
              {hasReport ? (
                <>
                  <span className="text-sm text-green-800">
                    All tasks are done and the report is in. Mark this project as completed?
                  </span>
                  <button
                    onClick={() => requestStatus('completed')}
                    className="rounded bg-green-600 px-2 py-1 text-xs text-white hover:bg-green-700"
                  >
                    Mark completed
                  </button>
                </>
              ) : (
                <span className="text-sm text-green-800">
                  All tasks are done. Write the post-project report below to complete this
                  project.
                </span>
              )}
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {canEdit && (
              <button
                onClick={() => setEditing(true)}
                className="rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
              >
                Edit project
              </button>
            )}

            {canReopen && (
              <button
                onClick={() => reopenProject(project.id)}
                className="rounded border border-red-300 px-3 py-1 text-sm text-red-600 hover:bg-red-50"
              >
                Reopen project
              </button>
            )}

            {canDelete && !confirmDelete && (
              <button
                onClick={() => setConfirmDelete(true)}
                className="rounded border border-red-300 px-3 py-1 text-sm text-red-600 hover:bg-red-50"
              >
                Delete project
              </button>
            )}
          </div>

          {canDelete && confirmDelete && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded border border-red-200 bg-red-50 p-3">
              <span className="text-sm text-red-800">
                Delete {project.title}, its tasks, and its report? Its linked events will be
                kept but unlinked. This can't be undone.
              </span>
              <button
                onClick={handleDelete}
                className="rounded bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
              >
                Yes, delete
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="rounded border border-gray-300 bg-white px-3 py-1 text-sm hover:bg-gray-100"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}

      {/* Linked events */}
      <div className="mt-4 rounded bg-white p-4 shadow">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Linked events ({linkedEvents.length})</h2>
          {canPlanEvent && (
            <Link
              to={`/events?project=${project.id}`}
              className="rounded bg-red-700 px-3 py-1 text-sm text-white hover:bg-red-800"
            >
              + Plan an event
            </Link>
          )}
        </div>

        {linkedEvents.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500">No events linked to this project yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-gray-100">
            {linkedEvents.map((e) => (
              <li
                key={e.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <span>
                  <Link
                    to={`/events/${e.id}`}
                    className="text-sm font-medium text-red-700 hover:underline"
                  >
                    {e.title}
                  </Link>
                  <span className="ml-2 text-sm text-gray-500">
                    {format(parseISO(e.date), 'MMM d, yyyy')} · {e.location}
                  </span>
                </span>
                <StatusBadge status={e.status} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Team */}
      <div className="mt-4 rounded bg-white p-4 shadow">
        <h2 className="font-semibold">Team ({team.length})</h2>

        {team.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500">No members on this project yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-gray-100">
            {team.map((m) => {
              const taskCount = project.tasks.filter((t) => t.assigneeId === m.id).length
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
                    <span className="text-xs text-gray-500">
                      {taskCount} {taskCount === 1 ? 'task' : 'tasks'}
                    </span>
                  </span>

                  {canEdit && (
                    <button
                      onClick={() => removeMember(project.id, m.id)}
                      className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-100"
                    >
                      Remove
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {canEdit && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select
              value={memberToAdd}
              onChange={(e) => setMemberToAdd(e.target.value)}
              className="rounded border border-gray-300 px-2 py-1 text-sm"
            >
              <option value="">Add a member…</option>
              {availableToAdd.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.grade})
                </option>
              ))}
            </select>
            <button
              onClick={() => {
                if (!memberToAdd) return
                addMember(project.id, memberToAdd)
                setMemberToAdd('')
              }}
              disabled={!memberToAdd}
              className="rounded bg-red-700 px-3 py-1 text-sm text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Add
            </button>
          </div>
        )}
        {canEdit && (
          <p className="mt-2 text-xs text-gray-500">
            Removing someone from the team unassigns their tasks.
          </p>
        )}
      </div>

      {/* Tasks */}
      <div className="mt-4 rounded bg-white p-4 shadow">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Tasks ({project.tasks.length})</h2>
          {canEdit && !showTaskForm && (
            <button
              onClick={() => setShowTaskForm(true)}
              className="rounded bg-red-700 px-3 py-1 text-sm text-white hover:bg-red-800"
            >
              + Add task
            </button>
          )}
        </div>

        {showTaskForm && canEdit && (
          <div className="mt-3">
            <TaskForm
              teamMembers={team}
              onSubmit={async (data) => {
  if (await addTask(project.id, data)) setShowTaskForm(false)
}}
              onCancel={() => setShowTaskForm(false)}
            />
          </div>
        )}

        {sortedTasks.length === 0 && !showTaskForm && (
          <p className="mt-3 text-sm text-gray-500">No tasks yet.</p>
        )}

        <ul className="mt-3 space-y-3">
          {sortedTasks.map((task) => {
            if (editingTaskId === task.id && canEdit) {
              return (
                <li key={task.id}>
                  <TaskForm
                    teamMembers={team}
                    title="Edit task"
                    submitLabel="Save changes"
                    initialValues={{
                      title: task.title,
                      assigneeId: task.assigneeId ?? '',
                      dueDate: task.dueDate ?? '',
                    }}
                    onSubmit={async (data) => {
  if (await updateTask(project.id, task.id, data)) setEditingTaskId(null)
}}
                    onCancel={() => setEditingTaskId(null)}
                  />
                </li>
              )
            }

            const taskStatus = TASK_STATUSES.find((s) => s.key === task.status)
            // Locked projects don't show overdue flags: nothing can be fixed anyway.
            const overdue = !locked && isOverdue(task)
            const assignee = nameOf(task.assigneeId)

            return (
              <li
                key={task.id}
                className={`rounded border p-3 ${
                  overdue ? 'border-red-200 bg-red-50' : 'border-gray-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p
                      className={`font-medium ${
                        task.status === 'done' ? 'text-gray-500 line-through' : ''
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                      {assignee ? `Assigned to ${assignee}` : 'Unassigned'}
                      {task.dueDate && ` · Due ${fmt(task.dueDate)}`}
                    </p>
                    {overdue && (
                      <span className="mt-1 inline-block rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">
                        Overdue
                      </span>
                    )}
                  </div>

                  {canEdit ? (
                    <span className="flex gap-1">
                      {TASK_STATUSES.map((s) => (
                        <button
                          key={s.key}
                          onClick={() => setTaskStatus(project.id, task.id, s.key)}
                          className={`rounded px-2 py-1 text-xs font-semibold ${
                            task.status === s.key
                              ? s.active
                              : 'border border-gray-300 bg-white text-gray-600 hover:bg-gray-100'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </span>
                  ) : (
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-semibold ${taskStatus.badge}`}
                    >
                      {taskStatus.label}
                    </span>
                  )}
                </div>

                {canEdit && confirmTaskDeleteId !== task.id && (
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => setEditingTaskId(task.id)}
                      className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-100"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setConfirmTaskDeleteId(task.id)}
                      className="rounded border border-red-300 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                )}

                {canEdit && confirmTaskDeleteId === task.id && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 rounded border border-red-200 bg-red-50 p-2">
                    <span className="text-sm text-red-800">Delete this task?</span>
                    <button
                      onClick={() => {
                        deleteTask(project.id, task.id)
                        setConfirmTaskDeleteId(null)
                      }}
                      className="rounded bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-700"
                    >
                      Yes, delete
                    </button>
                    <button
                      onClick={() => setConfirmTaskDeleteId(null)}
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
      </div>

      {/* Post-project report */}
      <ProjectReportSection project={project} canEdit={canEdit} />
    </div>
  )
}