import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { format } from 'date-fns'

const schema = z.object({
  name: z.string().min(2, 'Enter the full name'),
  grade: z.string().min(1, 'Enter a grade or section'),
  contact: z.string().optional(),
  joinedAt: z.string().min(1, 'Pick a date'),
})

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

export default function MemberForm({
  onSubmit,
  onCancel,
  initialValues,
  title = 'Add member',
  submitLabel = 'Save member',
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialValues ?? {
      name: '',
      grade: '',
      contact: '',
      joinedAt: format(new Date(), 'yyyy-MM-dd'),
    },
  })

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 rounded bg-white p-4 shadow">
      <h2 className="font-semibold">{title}</h2>

      <Field label="Full name" error={errors.name?.message}>
        <input className={inputClass} {...register('name')} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Grade / section" error={errors.grade?.message}>
          <input className={inputClass} placeholder="e.g. Grade 10 - Rizal" {...register('grade')} />
        </Field>
        <Field label="Joined" error={errors.joinedAt?.message}>
          <input type="date" className={inputClass} {...register('joinedAt')} />
        </Field>
      </div>

      <Field label="Contact (optional)">
        <input className={inputClass} placeholder="Phone or email" {...register('contact')} />
      </Field>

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