import { usePermissions } from '../../hooks/usePermissions'
import { useState } from 'react'
import { useInventory } from './InventoryContext'
import { useMembers } from '../members/MembersContext'
import Can from '../../components/Can'
import BagForm from './BagForm'
import AddToBagForm from './AddToBagForm'

// One row inside a bag: item name, quantity, and a "remove" control.
function BagLine({ line, itemName, onRemove }) {
  const [qty, setQty] = useState(1)
  const amount = Math.min(Math.max(qty, 1), line.quantity)

  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2">
      <span className="text-sm">
        <span className="font-semibold">{line.quantity} ×</span> {itemName}
      </span>

      <Can permission="inventory:edit">
        <span className="flex items-center gap-2">
          <input
            type="number"
            min={1}
            max={line.quantity}
            value={amount}
            onChange={(e) => setQty(Number(e.target.value))}
            className="w-16 rounded border border-gray-300 px-2 py-1 text-sm"
          />
          <button
            onClick={() => onRemove(amount)}
            className="rounded border border-gray-300 px-2 py-1 text-sm hover:bg-gray-100"
          >
            Remove
          </button>
          <button
            onClick={() => onRemove(line.quantity)}
            className="rounded border border-red-300 px-2 py-1 text-sm text-red-600 hover:bg-red-50"
          >
            Remove all
          </button>
        </span>
      </Can>
    </li>
  )
}

function BagCard({ bag }) {
  const { items, bags, getAvailable, updateBag, deleteBag, assignBag, addToBag, removeFromBag } =
    useInventory()
    const { members } = useMembers()
    const { can } = usePermissions()
    // If this member already holds a different bag, return that bag.
    const bagHeldBy = (memberId) =>
  bags.find((b) => b.assignedTo === memberId && b.id !== bag.id)

  const [editing, setEditing] = useState(false)
  const [adding, setAdding] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const assignee = members.find((m) => m.id === bag.assignedTo)
  const totalUnits = bag.contents.reduce((sum, c) => sum + c.quantity, 0)

  const options = items
    .map((i) => ({ id: i.id, name: i.name, available: getAvailable(i) }))
    .filter((o) => o.available > 0)

  if (editing) {
    return (
      <BagForm
        title={`Edit ${bag.name}`}
        submitLabel="Save changes"
        initialValues={{ name: bag.name, notes: bag.notes }}
        onSubmit={(data) => {
          updateBag(bag.id, data)
          setEditing(false)
        }}
        onCancel={() => setEditing(false)}
      />
    )
  }

  return (
    <div className="rounded bg-white p-4 shadow">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">{bag.name}</h2>
          {bag.notes && <p className="text-sm text-gray-500">{bag.notes}</p>}
        </div>
        <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">
          {totalUnits} {totalUnits === 1 ? 'item' : 'items'} inside
        </span>
      </div>

      {/* Assignment */}
      <div className="mt-3 text-sm">
        <span className="text-gray-500">Assigned to: </span>
        <Can permission="inventory:edit">
        <select
        value={bag.assignedTo ?? ''}
        onChange={(e) => assignBag(bag.id, e.target.value)}
        className="rounded border border-gray-300 px-2 py-1"
        >
        <option value="">Unassigned</option>
        {members.filter((m) => m.status === 'active').map((m) => {
            const other = bagHeldBy(m.id)
            return (
            <option key={m.id} value={m.id} disabled={Boolean(other)}>
                {m.name} ({m.grade}){other ? ` — has ${other.name}` : ''}
            </option>
            )
        })}
        </select>
        </Can>
        <Can permission="inventory:view">
          {!can('inventory:edit') && (
            <span className="font-medium">{assignee ? assignee.name : 'Unassigned'}</span>
        )}
        </Can>
      </div>

      {/* Contents */}
      <div className="mt-3">
        <h3 className="text-sm font-semibold">Contents</h3>
        {bag.contents.length === 0 ? (
          <p className="mt-1 text-sm text-gray-500">This bag is empty.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {bag.contents.map((line) => (
              <BagLine
                key={line.itemId}
                line={line}
                itemName={items.find((i) => i.id === line.itemId)?.name ?? 'Unknown item'}
                onRemove={(qty) => removeFromBag(bag.id, line.itemId, qty)}
              />
            ))}
          </ul>
        )}
      </div>

      {/* Actions */}
      <div className="mt-3 flex flex-wrap gap-2">
        <Can permission="inventory:edit">
          {!adding && (
            <button
              onClick={() => setAdding(true)}
              className="rounded border border-red-700 px-3 py-1 text-sm text-red-700 hover:bg-red-50"
            >
              + Add item
            </button>
          )}
          <button
            onClick={() => setEditing(true)}
            className="rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
          >
            Rename
          </button>
        </Can>

        <Can permission="inventory:manage">
          {!confirmDelete && (
            <button
              onClick={() => setConfirmDelete(true)}
              disabled={bag.contents.length > 0}
              title={bag.contents.length > 0 ? 'Empty the bag before deleting' : ''}
              className="rounded border border-red-300 px-3 py-1 text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Delete bag
            </button>
          )}
        </Can>
      </div>

      {adding && (
        <Can permission="inventory:edit">
          <AddToBagForm
            options={options}
            onSubmit={(data) => {
              addToBag(bag.id, data.itemId, data.quantity)
              setAdding(false)
            }}
            onCancel={() => setAdding(false)}
          />
        </Can>
      )}

      <Can permission="inventory:manage">
        {bag.contents.length > 0 && (
          <p className="mt-2 text-xs text-gray-500">
            Remove all items before deleting this bag.
          </p>
        )}

        {confirmDelete && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded border border-red-200 bg-red-50 p-3">
            <span className="text-sm text-red-800">
              Delete {bag.name}? This can't be undone.
            </span>
            <button
              onClick={() => deleteBag(bag.id)}
              className="rounded bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
            >
              Yes, delete
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              className="rounded border border-gray-300 bg-white px-3 py-1 text-sm hover:bg-gray-100"
            >
              Cancel
            </button>
          </div>
        )}
      </Can>
    </div>
  )
}

export default function BagsTab() {
  const { bags, addBag } = useInventory()
  const [showForm, setShowForm] = useState(false)

  return (
    <div className="space-y-3">
      <Can permission="inventory:edit">
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="rounded bg-red-700 px-4 py-2 text-white hover:bg-red-800"
          >
            + New bag
          </button>
        )}
      </Can>

      {showForm && (
        <BagForm
          onSubmit={(data) => {
            addBag(data)
            setShowForm(false)
          }}
          onCancel={() => setShowForm(false)}
        />
      )}

      {bags.length === 0 && <p className="text-gray-500">No bags yet.</p>}

      {bags.map((bag) => (
        <BagCard key={bag.id} bag={bag} />
      ))}
    </div>
  )
}