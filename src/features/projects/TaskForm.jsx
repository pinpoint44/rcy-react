import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const schema = z.object({
  title: z.string().min(3, 'Task must be at least 3 characters'),
  assigneeId: z.string().optional(),
  dueDate: z.string().optional(),
})

const DEFAULTS = { title: '', assigneeId: '', dueDate: '' }
const inputClass = 'mt-1 w-full rounded border border-gray-300 px-3 py-2'

// teamMembers: the member objects on this project's team
export default function TaskForm({
  teamMembers,
  onSubmit,
  onCancel,
  initialValues = DEFAULTS,
  title = 'Add task',
  submitLabel = 'Add task',
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialValues,
  })

  const submit = (data) => {
    onSubmit(data)
    reset(DEFAULTS)
  }

  return (
    <form
      onSubmit={handleSubmit(submit)}
      className="space-y-3 rounded border border-gray-200 bg-gray-50 p-3"
    >
      <h3 className="text-sm font-semibold">{title}</h3>

      <label className="block">
        <span className="text-sm font-medium">Task</span>
        <input className={inputClass} {...register('title')} />
        {errors.title && <span className="text-sm text-red-600">{errors.title.message}</span>}
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-sm font-medium">Assigned to</span>
          <select className={inputClass} {...register('assigneeId')}>
            <option value="">Unassigned</option>
            {teamMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
                {m.status === 'inactive' ? ' (inactive)' : ''}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-sm font-medium">Due date (optional)</span>
          <input type="date" className={inputClass} {...register('dueDate')} />
        </label>
      </div>

      {teamMembers.length === 0 && (
        <p className="text-xs text-gray-500">
          Add members to the project team first if you want to assign this task.
        </p>
      )}

      <div className="flex gap-2">
        <button type="submit" className="rounded bg-red-700 px-3 py-1 text-sm text-white hover:bg-red-800">
          {submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded border border-gray-300 bg-white px-3 py-1 text-sm hover:bg-gray-100"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}