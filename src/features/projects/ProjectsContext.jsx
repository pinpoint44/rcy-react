import { createContext, useContext, useState } from 'react'
import { SEED_PROJECTS } from './projectsData'

const ProjectsContext = createContext(null)

export function ProjectsProvider({ children }) {
  const [projects, setProjects] = useState(SEED_PROJECTS)

  // Apply a change to one project. Completed projects are locked,
  // so nothing changes unless the project is reopened first.
  const change = (id, fn) =>
    setProjects((prev) =>
      prev.map((p) => (p.id === id && p.status !== 'completed' ? fn(p) : p)),
    )

  // ---------- Projects ----------

  // Returns the new project's id.
  const addProject = (data, user) => {
    const id = crypto.randomUUID()
    setProjects((prev) => [
      ...prev,
      {
        id,
        title: data.title,
        description: data.description ?? '',
        status: 'planning',
        startDate: data.startDate,
        endDate: data.endDate,
        ownerId: user.id,
        ownerName: user.name,
        memberIds: [],
        report: null,
        tasks: [],
      },
    ])
    return id
  }

  const updateProject = (id, data) =>
    change(id, (p) => ({
      ...p,
      title: data.title,
      description: data.description ?? '',
      startDate: data.startDate,
      endDate: data.endDate,
    }))

  // Returns false if blocked: the project is locked, or it is being
  // completed without a post-project report.
  const setProjectStatus = (id, status) => {
    const target = projects.find((p) => p.id === id)
    if (!target || target.status === 'completed') return false
    if (status === 'completed' && !target.report) return false
    change(id, (p) => ({ ...p, status }))
    return true
  }

  // Only a completed project can be reopened. It goes back to Active.
  // The report is kept so it can be edited and the project completed again.
  const reopenProject = (id) =>
    setProjects((prev) =>
      prev.map((p) =>
        p.id === id && p.status === 'completed' ? { ...p, status: 'active' } : p,
      ),
    )

  const deleteProject = (id) =>
    setProjects((prev) => prev.filter((p) => p.id !== id))

  // ---------- Report ----------

  // Create or replace the post-project report.
  const saveReport = (id, data, user) =>
    change(id, (p) => ({
      ...p,
      report: {
        summary: data.summary,
        outcomes: data.outcomes,
        participantCount: data.participantCount,
        challenges: data.challenges ?? '',
        lessons: data.lessons ?? '',
        submittedById: user.id,
        submittedByName: user.name,
        updatedAt: new Date().toISOString(),
      },
    }))

  // ---------- Team ----------

  const addMember = (id, memberId) =>
    change(id, (p) =>
      p.memberIds.includes(memberId)
        ? p
        : { ...p, memberIds: [...p.memberIds, memberId] },
    )

  // Removing someone from the team unassigns their tasks.
  const removeMember = (id, memberId) =>
    change(id, (p) => ({
      ...p,
      memberIds: p.memberIds.filter((m) => m !== memberId),
      tasks: p.tasks.map((t) =>
        t.assigneeId === memberId ? { ...t, assigneeId: null } : t,
      ),
    }))

  // ---------- Tasks ----------

  const addTask = (id, data) =>
    change(id, (p) => ({
      ...p,
      tasks: [
        ...p.tasks,
        {
          id: crypto.randomUUID(),
          title: data.title,
          assigneeId: data.assigneeId || null,
          dueDate: data.dueDate ?? '',
          status: 'todo',
        },
      ],
    }))

  const updateTask = (id, taskId, data) =>
    change(id, (p) => ({
      ...p,
      tasks: p.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              title: data.title,
              assigneeId: data.assigneeId || null,
              dueDate: data.dueDate ?? '',
            }
          : t,
      ),
    }))

  const setTaskStatus = (id, taskId, status) =>
    change(id, (p) => ({
      ...p,
      tasks: p.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
    }))

  const deleteTask = (id, taskId) =>
    change(id, (p) => ({ ...p, tasks: p.tasks.filter((t) => t.id !== taskId) }))

  return (
    <ProjectsContext.Provider
      value={{
        projects,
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