import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { todayInSchool } from '../../lib/schoolDate'

// originalDate is the event's current date when editing, or '' for a new event.
// Keeping the same date is always fine, but a date can't be set in the past.
const makeSchema = (originalDate) =>
  z.object({
    title: z
      .string()
      .trim()
      .min(3, 'Title must be at least 3 characters')
      .max(100, 'Keep the title under 100 characters'),
    date: z
      .string()
      .min(1, 'Pick a date')
      .refine(
        (d) => d === '' || d === originalDate || d >= todayInSchool(),
        "The date can't be in the past.",
      ),
    time: z.string().min(1, 'Pick a time'),
    location: z
      .string()
      .trim()
      .min(2, 'Enter a location')
      .max(100, 'Keep it under 100 characters'),
    description: z.string().max(1000, 'Keep it under 1000 characters').optional(),
    projectId: z.string().optional(),
  })

const DEFAULTS = {
  title: '',
  date: '',
  time: '',
  location: '',
  description: '',
  projectId: '',
}

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {error && <span className="text-sm text-red-600">{error}</span>}
    </label>
  )
}

const inputClass = 'mt-1 w-full rounded border border-gray-300 px-3 py-2'

// projectOptions: [{ id, title }] of projects this event can be linked to
export default function EventForm({
  onSubmit,
  onCancel,
  initialValues = DEFAULTS,
  projectOptions = [],
  title = 'New event',
  submitLabel = 'Submit for approval',
}) {
  const [submitting, setSubmitting] = useState(false)

  const originalDate = initialValues.date ?? ''
  const schema = useMemo(() => makeSchema(originalDate), [originalDate])

  // Earliest date the picker offers.
  const today = todayInSchool()
  const minDate = originalDate && originalDate < today ? originalDate : today

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialValues,
  })

  const submit = async (data) => {
    setSubmitting(true)
    await onSubmit(data)
    setSubmitting(false)
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(submit)}
      className="space-y-3 rounded bg-white p-4 shadow"
    >
      <h2 className="font-semibold">{title}</h2>

      <Field label="Title" error={errors.title?.message}>
        <input className={inputClass} {...register('title')} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Date" error={errors.date?.message}>
          <input type="date" min={minDate} className={inputClass} {...register('date')} />
        </Field>
        <Field label="Time" error={errors.time?.message}>
          <input type="time" className={inputClass} {...register('time')} />
        </Field>
      </div>

      <Field label="Location" error={errors.location?.message}>
        <input className={inputClass} {...register('location')} />
      </Field>

      <Field label="Linked project (optional)">
        <select className={inputClass} {...register('projectId')}>
          <option value="">No project</option>
          {projectOptions.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Description (optional)" error={errors.description?.message}>
        <textarea rows={3} className={inputClass} {...register('description')} />
      </Field>

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-red-700 px-4 py-2 text-white hover:bg-red-800 disabled:opacity-60"
        >
          {submitting ? 'Saving…' : submitLabel}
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