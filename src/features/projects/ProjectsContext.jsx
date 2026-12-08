import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { friendlyError } from '../../lib/dbErrors'
import { useRefetchOnFocus } from '../../hooks/useRefetchOnFocus'
import { useAuth } from '../auth/AuthContext'

const ProjectsContext = createContext(null)

const NOT_SAVED =
  "That change wasn't saved. The project may be completed (locked), or you may not have permission."

const NOT_ON_TEAM = { '23503': "That person isn't on this project's team." }
const ALREADY_ON_TEAM = { '23505': 'That member is already on the team.' }

// Group the rows by project and shape them the way the screens expect.
function buildProjects(projectRows, memberRows, taskRows, reportRows) {
  const teams = {}
  for (const r of memberRows) {
    if (!teams[r.project_id]) teams[r.project_id] = []
    teams[r.project_id].push(r.member_id)
  }

  const tasks = {}
  for (const t of taskRows) {
    if (!tasks[t.project_id]) tasks[t.project_id] = []
    tasks[t.project_id].push({
      id: t.id,
      title: t.title,
      assigneeId: t.assignee_id,
      dueDate: t.due_date ?? '',
      status: t.status,
    })
  }

  const reports = {}
  for (const r of reportRows) {
    reports[r.project_id] = {
      summary: r.summary,
      outcomes: r.outcomes,
      participantCount: r.participant_count,
      challenges: r.challenges,
      lessons: r.lessons,
      submittedByName: r.submitted_by_name,
      updatedAt: r.updated_at,
    }
  }

  return projectRows.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    status: p.status,
    startDate: p.start_date,
    endDate: p.end_date,
    ownerId: p.owner_id,
    ownerName: p.owner_name,
    memberIds: teams[p.id] ?? [],
    tasks: tasks[p.id] ?? [],
    report: reports[p.id] ?? null,
  }))
}

export function ProjectsProvider({ children }) {
  const { user } = useAuth()
  const userId = user?.id ?? null

  const [projects, setProjects] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const latest = useRef(0) // ignores out-of-date responses
  const busy = useRef(false) // one project-level action at a time

  const reload = useCallback(async () => {
    const requestId = ++latest.current

    const [p, m, t, r] = await Promise.all([
      supabase
        .from('projects')
        .select('id, title, description, status, start_date, end_date, owner_id, owner_name')
        .order('end_date'),
      supabase.from('project_members').select('project_id, member_id'),
      supabase
        .from('project_tasks')
        .select('id, project_id, title, assignee_id, due_date, status')
        .order('created_at'),
      supabase
        .from('project_reports')
        .select(
          'project_id, summary, outcomes, participant_count, challenges, lessons, submitted_by_name, updated_at',
        ),
    ])

    if (requestId !== latest.current) return

    if (p.error || m.error || t.error || r.error) {
      setError('Could not load projects. Please try again.')
    } else {
      setProjects(buildProjects(p.data, m.data, t.data, r.data))
      setError('')
    }
    setLoaded(true)
  }, [])

  useEffect(() => {
    latest.current++
    setProjects([])
    setLoaded(false)
    setError('')
    if (userId) reload()
  }, [userId, reload])

  useRefetchOnFocus(reload, Boolean(userId))

  const loading = Boolean(userId) && !loaded

  // Project-level actions run one at a time. Returns false if one is already running.
  const run = async (action) => {
    if (busy.current) return false
    busy.current = true
    setError('')
    try {
      return await action()
    } finally {
      busy.current = false
    }
  }

  // Finishes a write. A change the database quietly filtered out
  // (for example on a locked project) counts as a failure.
  const finish = async (request, overrides) => {
    const { data, error: err } = await request
    if (err) {
      setError(friendlyError(err, overrides))
      return false
    }
    if (!data?.length) {
      setError(NOT_SAVED)
      return false
    }
    await reload()
    return true
  }

  // Finishes a function call (no rows come back).
  const call = async (request) => {
    const { error: err } = await request
    if (err) {
      setError(friendlyError(err))
      return false
    }
    await reload()
    return true
  }

  // ---------- Projects ----------

  // Returns the new project's id, or null if it failed.
  // The database fills in the owner and sets the status to Planning.
  const addProject = (data) =>
    run(async () => {
      const { data: row, error: err } = await supabase
        .from('projects')
        .insert({
          title: data.title.trim(),
          description: (data.description ?? '').trim(),
          start_date: data.startDate,
          end_date: data.endDate,
        })
        .select('id')
        .single()

      if (err) {
        setError(friendlyError(err))
        return null
      }
      await reload()
      return row.id
    })

  const updateProject = (id, data) =>
    run(() =>
      finish(
        supabase
          .from('projects')
          .update({
            title: data.title.trim(),
            description: (data.description ?? '').trim(),
            start_date: data.startDate,
            end_date: data.endDate,
          })
          .eq('id', id)
          .select('id'),
      ),
    )

  // The database refuses "completed" without a report, and any change
  // to a completed project.
  const setProjectStatus = (id, status) =>
    run(() =>
      finish(supabase.from('projects').update({ status }).eq('id', id).select('id')),
    )

  // Admin only. The project goes back to Active, and keeps its report.
  const reopenProject = (id) =>
    run(() => call(supabase.rpc('reopen_project', { p_project_id: id })))

  // Admin only. Linked events are kept but unlinked.
  const deleteProject = (id) =>
    run(() => call(supabase.rpc('delete_project', { p_project_id: id })))

  // ---------- Report ----------

  // The database records who wrote it and when.
  const saveReport = (id, data) =>
    run(() =>
      call(
        supabase.rpc('save_project_report', {
          p_project_id: id,
          p_summary: data.summary.trim(),
          p_outcomes: data.outcomes.trim(),
          p_participant_count: data.participantCount,
          p_challenges: (data.challenges ?? '').trim(),
          p_lessons: (data.lessons ?? '').trim(),
        }),
      ),
    )

  // ---------- Team (not gated, so quick clicks all go through) ----------

  const addMember = (projectId, memberId) => {
    setError('')
    return finish(
      supabase
        .from('project_members')
        .insert({ project_id: projectId, member_id: memberId })
        .select('member_id'),
      ALREADY_ON_TEAM,
    )
  }

  // Removing someone also unassigns their tasks (the database does that).
  const removeMember = (projectId, memberId) => {
    setError('')
    return finish(
      supabase
        .from('project_members')
        .delete()
        .eq('project_id', projectId)
        .eq('member_id', memberId)
        .select('member_id'),
    )
  }

  // ---------- Tasks (not gated either) ----------

  const addTask = (projectId, data) => {
    setError('')
    return finish(
      supabase
        .from('project_tasks')
        .insert({
          project_id: projectId,
          title: data.title.trim(),
          assignee_id: data.assigneeId || null,
          due_date: data.dueDate || null,
        })
        .select('id'),
      NOT_ON_TEAM,
    )
  }

  const updateTask = (projectId, taskId, data) => {
    setError('')
    return finish(
      supabase
        .from('project_tasks')
        .update({
          title: data.title.trim(),
          assignee_id: data.assigneeId || null,
          due_date: data.dueDate || null,
        })
        .eq('id', taskId)
        .select('id'),
      NOT_ON_TEAM,
    )
  }

  const setTaskStatus = (projectId, taskId, status) => {
    setError('')
    return finish(
      supabase.from('project_tasks').update({ status }).eq('id', taskId).select('id'),
    )
  }

  const deleteTask = (projectId, taskId) => {
    setError('')
    return finish(supabase.from('project_tasks').delete().eq('id', taskId).select('id'))
  }

  return (
    <ProjectsContext.Provider
      value={{
        projects,
        loading,
        error,
        addProject,
        updateProject,
        setProjectStatus,
        reopenProject,
        deleteProject,
        saveReport,
        addMember,
        removeMember,
        addTask,
        updateTask,
        setTaskStatus,
        deleteTask,
      }}
    >
      {children}
    </ProjectsContext.Provider>
  )
}

export function useProjects() {
  return useContext(ProjectsContext)
}