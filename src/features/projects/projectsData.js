import { format } from 'date-fns'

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

export const todayString = () => format(new Date(), 'yyyy-MM-dd')

// A task is overdue if it has a due date in the past and isn't done.
export const isOverdue = (task) =>
  Boolean(task.dueDate) && task.status !== 'done' && task.dueDate < todayString()

export const getProgress = (project) => {
  const total = project.tasks.length
  const done = project.tasks.filter((t) => t.status === 'done').length
  return { total, done, percent: total === 0 ? 0 : Math.round((done / total) * 100) }
}

export const SEED_PROJECTS = [
  {
    id: 'p1',
    title: 'Blood Donation Awareness Campaign',
    description: 'Promote the December blood drive across the school.',
    status: 'active',
    startDate: '2026-11-25',
    endDate: '2026-12-20',
    ownerId: 'steering',
    ownerName: 'Stan Steering',
    memberIds: ['m1', 'm2', 'm3'],
    report: null,
    tasks: [
      { id: 't1', title: 'Design posters', assigneeId: 'm1', dueDate: '2026-12-01', status: 'in_progress' },
      { id: 't2', title: 'Coordinate with the local chapter', assigneeId: 'm3', dueDate: '2026-12-10', status: 'todo' },
      { id: 't3', title: 'Post on school bulletin boards', assigneeId: 'm2', dueDate: '2026-12-12', status: 'todo' },
      { id: 't4', title: 'Prepare donor sign-up sheet', assigneeId: 'm3', dueDate: '2026-11-30', status: 'done' },
    ],
  },
  {
    id: 'p2',
    title: 'First Aid Training Program',
    description: 'Basic first aid sessions for new members.',
    status: 'planning',
    startDate: '2026-12-08',
    endDate: '2026-12-15',
    ownerId: 'steering',
    ownerName: 'Stan Steering',
    memberIds: ['m4', 'm5'],
    report: null,
    tasks: [
      { id: 't5', title: 'Reserve the school gym', assigneeId: 'm5', dueDate: '2026-12-08', status: 'todo' },
      { id: 't6', title: 'Prepare training slides', assigneeId: null, dueDate: '', status: 'todo' },
    ],
  },
  {
    id: 'p3',
    title: 'School Clean-Up Initiative',
    description: 'Campus and barangay plaza clean-up.',
    status: 'completed',
    startDate: '2026-10-20',
    endDate: '2026-11-20',
    ownerId: 'steering',
    ownerName: 'Stan Steering',
    memberIds: ['m1', 'm2', 'm6'],
    report: {
      summary:
        'A month-long clean-up of the school grounds, capped by a joint clean-up of the barangay plaza with the youth council.',
      outcomes:
        'Cleared the east school grounds and the plaza, and filled about 40 sacks of waste. Volunteers also set up segregation bins at the plaza.',
      participantCount: 28,
      challenges: 'There were not enough gloves for all volunteers on the plaza day.',
      lessons: 'Request supplies from Logistics at least a week ahead, and confirm the count the day before.',
      submittedById: 'steering',
      submittedByName: 'Stan Steering',
      updatedAt: '2026-11-21T09:00:00.000Z',
    },
    tasks: [
      { id: 't7', title: 'Recruit volunteers', assigneeId: 'm1', dueDate: '2026-11-01', status: 'done' },
      { id: 't8', title: 'Borrow cleaning supplies', assigneeId: 'm6', dueDate: '2026-11-10', status: 'done' },
    ],
  },
]