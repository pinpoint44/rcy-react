import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const schema = z
  .object({
    title: z.string().min(3, 'Title must be at least 3 characters'),
    description: z.string().optional(),
    startDate: z.string().min(1, 'Pick a start date'),
    endDate: z.string().min(1, 'Pick an end date'),
  })
  .refine((d) => d.endDate >= d.startDate, {
    message: 'End date must be on or after the start date',
    path: ['endDate'],
  })

const DEFAULTS = { title: '', description: '', startDate: '', endDate: '' }
const inputClass = 'mt-1 w-full rounded border border-gray-300 px-3 py-2'

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {error && <span className="text-sm text-red-600">{error}</span>}
    </label>
  )
}

export default function ProjectForm({
  onSubmit,
  onCancel,
  initialValues = DEFAULTS,
  title = 'New project',
  submitLabel = 'Create project',
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialValues,
  })

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 rounded bg-white p-4 shadow">
      <h2 className="font-semibold">{title}</h2>

      <Field label="Project title" error={errors.title?.message}>
        <input className={inputClass} {...register('title')} />
      </Field>

      <Field label="Description (optional)">
        <textarea rows={3} className={inputClass} {...register('description')} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Start date" error={errors.startDate?.message}>
          <input type="date" className={inputClass} {...register('startDate')} />
        </Field>
        <Field label="End date" error={errors.endDate?.message}>
          <input type="date" className={inputClass} {...register('endDate')} />
        </Field>
      </div>

      <div className="flex gap-2">
        <button type="submit" className="rounded bg-red-700 px-4 py-2 text-white hover:bg-red-800">
          {submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded border border-gray-300 px-4 py-2 hover:bg-gray-100"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}