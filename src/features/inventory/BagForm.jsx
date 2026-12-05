import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const schema = z.object({
  name: z.string().min(2, 'Enter a bag name'),
  notes: z.string().optional(),
})

const inputClass = 'mt-1 w-full rounded border border-gray-300 px-3 py-2'

export default function BagForm({
  onSubmit,
  onCancel,
  initialValues = { name: '', notes: '' },
  title = 'New bag',
  submitLabel = 'Create bag',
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

      <label className="block">
        <span className="text-sm font-medium">Bag name</span>
        <input className={inputClass} {...register('name')} />
        {errors.name && <span className="text-sm text-red-600">{errors.name.message}</span>}
      </label>

      <label className="block">
        <span className="text-sm font-medium">Notes (optional)</span>
        <input className={inputClass} {...register('notes')} />
      </label>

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