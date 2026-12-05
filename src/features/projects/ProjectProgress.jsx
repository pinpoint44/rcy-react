import { getProgress } from './projectsData'

export default function ProjectProgress({ project }) {
  const { done, total, percent } = getProgress(project)

  return (
    <div>
      <div className="flex justify-between text-xs text-gray-500">
        <span>{total === 0 ? 'No tasks yet' : `${done} of ${total} tasks done`}</span>
        {total > 0 && <span>{percent}%</span>}
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded bg-gray-200">
        <div className="h-full bg-green-600" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}