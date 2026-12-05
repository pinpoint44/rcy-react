import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const schema = z.object({
  summary: z.string().min(20, 'Write at least a couple of sentences').max(1000, 'Keep it under 1000 characters'),
  outcomes: z.string().min(10, 'Describe what was achieved').max(1000, 'Keep it under 1000 characters'),
  participantCount: z.string().regex(/^\d+$/, 'Enter a whole number (0 or more)'),
  challenges: z.string().max(1000, 'Keep it under 1000 characters').optional(),
  lessons: z.string().max(1000, 'Keep it under 1000 characters').optional(),
})

const DEFAULTS = {
  summary: '',
  outcomes: '',
  participantCount: '',
  challenges: '',
  lessons: '',
}

const inputClass = 'mt-1 w-full rounded border border-gray-300 px-3 py-2'

function Field({ label, hint, error, children }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      {hint && <span className="ml-2 text-xs text-gray-500">{hint}</span>}
      {children}
      {error && <span className="text-sm text-red-600">{error}</span>}
    </label>
  )
}

export default function ProjectReportForm({
  onSubmit,
  onCancel,
  initialValues = DEFAULTS,
  submitLabel = 'Save report',
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialValues,
  })

  const submit = (data) => {
    onSubmit({ ...data, participantCount: Number(data.participantCount) })
  }

  return (
    <form
      onSubmit={handleSubmit(submit)}
      className="space-y-3 rounded border border-gray-200 bg-gray-50 p-3"
    >
      <Field label="Summary" hint="What was this project about?" error={errors.summary?.message}>
        <textarea rows={3} className={inputClass} {...register('summary')} />
      </Field>

      <Field label="Outcomes" hint="What was achieved?" error={errors.outcomes?.message}>
        <textarea rows={3} className={inputClass} {...register('outcomes')} />
      </Field>

      <Field label="Number of participants" error={errors.participantCount?.message}>
        <input type="number" min={0} className={inputClass} {...register('participantCount')} />
      </Field>

      <Field label="Challenges (optional)" error={errors.challenges?.message}>
        <textarea rows={2} className={inputClass} {...register('challenges')} />
      </Field>

      <Field
        label="Lessons learned (optional)"
        hint="Helps next year's officers"
        error={errors.lessons?.message}
      >
        <textarea rows={2} className={inputClass} {...register('lessons')} />
      </Field>

      <div className="flex gap-2">
        <button type="submit" className="rounded bg-red-700 px-4 py-2 text-sm text-white hover:bg-red-800">
          {submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded border border-gray-300 bg-white px-4 py-2 text-sm hover:bg-gray-100"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}