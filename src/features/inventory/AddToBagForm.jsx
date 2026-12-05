import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const inputClass = 'mt-1 w-full rounded border border-gray-300 px-3 py-2'

// options: [{ id, name, available }] of items that still have stock
export default function AddToBagForm({ options, onSubmit, onCancel }) {
  const schema = z
    .object({
      itemId: z.string().min(1, 'Pick an item'),
      quantity: z.coerce.number().int().min(1, 'Must be at least 1'),
    })
    .superRefine((val, ctx) => {
      const opt = options.find((o) => o.id === val.itemId)
      if (opt && val.quantity > opt.available) {
        ctx.addIssue({
          code: 'custom',
          path: ['quantity'],
          message: `Only ${opt.available} available`,
        })
      }
    })

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { itemId: '', quantity: 1 },
  })

  if (options.length === 0) {
    return (
      <div className="mt-3 rounded border border-gray-200 bg-gray-50 p-3 text-sm">
        <p className="text-gray-600">Nothing is available to add right now.</p>
        <button
          onClick={onCancel}
          className="mt-2 rounded border border-gray-300 px-3 py-1 hover:bg-gray-100"
        >
          Close
        </button>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mt-3 space-y-3 rounded border border-gray-200 bg-gray-50 p-3"
    >
      <h3 className="text-sm font-semibold">Add an item to this bag</h3>

      <div className="grid grid-cols-3 gap-3">
        <label className="col-span-2 block">
          <span className="text-sm font-medium">Item</span>
          <select className={inputClass} {...register('itemId')}>
            <option value="">Select an item…</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} ({o.available} available)
              </option>
            ))}
          </select>
          {errors.itemId && <span className="text-sm text-red-600">{errors.itemId.message}</span>}
        </label>

        <label className="block">
          <span className="text-sm font-medium">Quantity</span>
          <input type="number" className={inputClass} {...register('quantity')} />
          {errors.quantity && (
            <span className="text-sm text-red-600">{errors.quantity.message}</span>
          )}
        </label>
      </div>

      <div className="flex gap-2">
        <button type="submit" className="rounded bg-red-700 px-3 py-1 text-sm text-white hover:bg-red-800">
          Add to bag
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}