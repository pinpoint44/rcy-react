import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CATEGORIES, CONDITIONS } from './inventoryData'

const inputClass = 'mt-1 w-full rounded border border-gray-300 px-3 py-2'

const DEFAULTS = {
  name: '',
  category: CATEGORIES[0],
  total: 1,
  lowStockAt: 1,
  condition: CONDITIONS[0],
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

export default function ItemForm({
  onSubmit,
  onCancel,
  initialValues = DEFAULTS,
  title = 'Add item',
  submitLabel = 'Save item',
  minTotal = 1,
}) {
  // minTotal stops the total from going below what is currently on loan.
  const schema = z.object({
    name: z.string().min(2, 'Enter an item name'),
    category: z.string().min(1, 'Pick a category'),
    total: z.coerce
      .number()
      .int()
      .min(minTotal, minTotal > 1 ? `${minTotal} are on loan or in bags, so total can't be lower` : 'Must be at least 1'),
    lowStockAt: z.coerce.number().int().min(0, 'Cannot be negative'),
    condition: z.string().min(1, 'Pick a condition'),
  })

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

      <Field label="Item name" error={errors.name?.message}>
        <input className={inputClass} {...register('name')} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Category" error={errors.category?.message}>
          <select className={inputClass} {...register('category')}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Condition" error={errors.condition?.message}>
          <select className={inputClass} {...register('condition')}>
            {CONDITIONS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Total quantity" error={errors.total?.message}>
          <input type="number" className={inputClass} {...register('total')} />
        </Field>
        <Field label="Low-stock warning at" error={errors.lowStockAt?.message}>
          <input type="number" className={inputClass} {...register('lowStockAt')} />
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