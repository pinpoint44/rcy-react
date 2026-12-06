import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const schema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(100, 'Keep the title under 100 characters'),
  body: z
    .string()
    .trim()
    .min(5, 'Write a short message')
    .max(1000, 'Keep it under 1000 characters'),
  pinned: z.boolean(),
})

const DEFAULTS = { title: '', body: '', pinned: false }
const inputClass = 'mt-1 w-full rounded border border-gray-300 px-3 py-2'

export default function AnnouncementForm({
  onSubmit,
  onCancel,
  initialValues = DEFAULTS,
  heading = 'New announcement',
  submitLabel = 'Post',
}) {
  const [submitting, setSubmitting] = useState(false)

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
      onSubmit={handleSubmit(submit)}
      className="space-y-3 rounded border border-gray-200 bg-gray-50 p-3"
    >
      <h3 className="text-sm font-semibold">{heading}</h3>

      <label className="block">
        <span className="text-sm font-medium">Title</span>
        <input className={inputClass} {...register('title')} />
        {errors.title && (
          <span className="text-sm text-red-600">{errors.title.message}</span>
        )}
      </label>

      <label className="block">
        <span className="text-sm font-medium">Message</span>
        <textarea rows={4} className={inputClass} {...register('body')} />
        {errors.body && (
          <span className="text-sm text-red-600">{errors.body.message}</span>
        )}
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="h-4 w-4 accent-red-700" {...register('pinned')} />
        Pin to the top
      </label>

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-red-700 px-4 py-2 text-sm text-white hover:bg-red-800 disabled:opacity-60"
        >
          {submitting ? 'Saving…' : submitLabel}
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