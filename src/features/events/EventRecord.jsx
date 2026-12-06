import { format, parseISO } from 'date-fns'
import { ROLE_LABELS } from '../../lib/permissions'

const when = (iso) => format(parseISO(iso), 'MMM d, yyyy h:mm a')

// Who approved or rejected the event, and who edited it after approval.
export default function EventRecord({ event }) {
  const showDecision =
    event.decidedAt && event.decidedByName && event.status !== 'pending'
  const showEdit = event.editedAt && event.editedByName

  if (!showDecision && !showEdit) return null

  return (
    <div className="mt-1 space-y-0.5 text-xs text-gray-500">
      {showDecision && (
        <p>
          {event.status === 'rejected' ? 'Rejected' : 'Approved'} by {event.decidedByName} (
          {ROLE_LABELS[event.decidedByRole] ?? 'Officer'}) · {when(event.decidedAt)}
        </p>
      )}
      {showEdit && (
        <p className="italic">
          Edited after approval by {event.editedByName} · {when(event.editedAt)}
        </p>
      )}
    </div>
  )
}
