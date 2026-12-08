import { todayInSchool } from '../../lib/schoolDate'

export const PROJECT_STATUSES = [
  { key: 'planning', label: 'Planning', badge: 'bg-blue-100 text-blue-800' },
  { key: 'active', label: 'Active', badge: 'bg-green-100 text-green-800' },
  { key: 'on_hold', label: 'On hold', badge: 'bg-yellow-100 text-yellow-800' },
  { key: 'completed', label: 'Completed', badge: 'bg-gray-200 text-gray-700' },
]

export const TASK_STATUSES = [
  { key: 'todo', label: 'To do', active: 'bg-gray-600 text-white', badge: 'bg-gray-200 text-gray-700' },
  { key: 'in_progress', label: 'In progress', active: 'bg-blue-600 text-white', badge: 'bg-blue-100 text-blue-800' },
  { key: 'done', label: 'Done', active: 'bg-green-600 text-white', badge: 'bg-green-100 text-green-800' },
]

// Today on the school's clock (Philippine time), the same clock the database uses.
export const todayString = todayInSchool

// A task is overdue if it has a due date in the past and isn't done.
export const isOverdue = (task) =>
  Boolean(task.dueDate) && task.status !== 'done' && task.dueDate < todayString()

export const getProgress = (project) => {
  const total = project.tasks.length
  const done = project.tasks.filter((t) => t.status === 'done').length
  return { total, done, percent: total === 0 ? 0 : Math.round((done / total) * 100) }
}