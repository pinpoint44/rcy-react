import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const inputClass = 'mt-1 w-full rounded border border-gray-300 px-3 py-2'

export default function BorrowForm({ item, available, onSubmit, onCancel }) {
  const schema = z.object({
    quantity: z.coerce
      .number()
      .int()
      .min(1, 'Must be at least 1')
      .max(available, `Only ${available} available`),
    borrower: z.string().min(2, 'Enter who is borrowing'),
    purpose: z.string().optional(),
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { quantity: 1, borrower: '', purpose: '' },
  })

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mt-3 space-y-3 rounded border border-gray-200 bg-gray-50 p-3"
    >
      <h3 className="text-sm font-semibold">
        Borrow {item.name} ({available} available)
      </h3>

      <div className="grid grid-cols-3 gap-3">
        <label className="block">
          <span className="text-sm font-medium">Quantity</span>
          <input type="number" className={inputClass} {...register('quantity')} />
          {errors.quantity && (
            <span className="text-sm text-red-600">{errors.quantity.message}</span>
          )}
        </label>

        <label className="block">
          <span className="text-sm font-medium">Borrower</span>
          <input className={inputClass} {...register('borrower')} />
          {errors.borrower && (
            <span className="text-sm text-red-600">{errors.borrower.message}</span>
          )}
        </label>

        <label className="block">
          <span className="text-sm font-medium">Purpose / event</span>
          <input className={inputClass} {...register('purpose')} />
        </label>
      </div>

      <div className="flex gap-2">
        <button type="submit" className="rounded bg-red-700 px-3 py-1 text-sm text-white hover:bg-red-800">
          Confirm borrow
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