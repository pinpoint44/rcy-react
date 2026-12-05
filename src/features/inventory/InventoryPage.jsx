import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { useInventory } from './InventoryContext'
import Can from '../../components/Can'
import PageHeader from '../../components/PageHeader'
import ItemForm from './ItemForm'
import BorrowForm from './BorrowForm'

export default function InventoryPage() {
  const { items, loans, getAvailable, isLowStock, addItem, borrowItem, returnLoan } =
    useInventory()
  const [tab, setTab] = useState('items')
  const [showItemForm, setShowItemForm] = useState(false)
  const [borrowingId, setBorrowingId] = useState(null)

  const handleAdd = (data) => {
    addItem(data)
    setShowItemForm(false)
  }

  const handleBorrow = (item, data) => {
    borrowItem(item, data)
    setBorrowingId(null)
  }

  const activeLoans = loans.filter((l) => !l.returnedAt)
  const sortedLoans = [...loans].sort((a, b) => {
    if (!a.returnedAt && b.returnedAt) return -1
    if (a.returnedAt && !b.returnedAt) return 1
    return b.borrowedAt.localeCompare(a.borrowedAt)
  })

  return (
    <div>
      <PageHeader
        title="Inventory"
        subtitle="What we own, what is out on loan, and what is running low."
      />

      <div className="space-y-4 px-6 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1">
            {[
              ['items', 'Items'],
              ['loans', `Loans (${activeLoans.length} out)`],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`rounded px-3 py-1 text-sm ${
                  tab === key ? 'bg-red-700 text-white' : 'bg-white shadow hover:bg-red-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <Can permission="inventory:edit">
            {tab === 'items' && !showItemForm && (
              <button
                onClick={() => setShowItemForm(true)}
                className="rounded bg-red-700 px-4 py-2 text-white hover:bg-red-800"
              >
                + Add item
              </button>
            )}
          </Can>
        </div>

        {showItemForm && (
          <ItemForm onSubmit={handleAdd} onCancel={() => setShowItemForm(false)} />
        )}

        {tab === 'items' && (
          <div className="space-y-3">
            {items.map((item) => {
              const available = getAvailable(item)
              const low = isLowStock(item)
              return (
                <div key={item.id} className="rounded bg-white p-4 shadow">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="font-semibold">{item.name}</h2>
                      <p className="text-sm text-gray-500">
                        {item.category} · Condition: {item.condition}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-lg font-bold">
                        {available}{' '}
                        <span className="text-sm font-normal text-gray-500">
                          of {item.total} available
                        </span>
                      </p>
                      {low && (
                        <span className="rounded bg-yellow-100 px-2 py-0.5 text-xs font-semibold text-yellow-800">
                          Low stock
                        </span>
                      )}
                    </div>
                  </div>

                  <Can permission="inventory:edit">
                    {borrowingId !== item.id && (
                      <button
                        onClick={() => setBorrowingId(item.id)}
                        disabled={available === 0}
                        className="mt-3 rounded border border-red-700 px-3 py-1 text-sm text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Borrow
                      </button>
                    )}
                    {borrowingId === item.id && (
                      <BorrowForm
                        item={item}
                        available={available}
                        onSubmit={(data) => handleBorrow(item, data)}
                        onCancel={() => setBorrowingId(null)}
                      />
                    )}
                  </Can>
                </div>
              )
            })}
          </div>
        )}

        {tab === 'loans' && (
          <div className="space-y-3">
            {sortedLoans.length === 0 && <p className="text-gray-500">No loans yet.</p>}

            {sortedLoans.map((loan) => (
              <div key={loan.id} className="rounded bg-white p-4 shadow">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold">
                    {loan.quantity} × {loan.itemName}
                  </h2>
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-semibold ${
                      loan.returnedAt
                        ? 'bg-gray-200 text-gray-700'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {loan.returnedAt ? 'Returned' : 'Out'}
                  </span>
                </div>

                <p className="mt-1 text-sm text-gray-600">
                  Borrowed by {loan.borrower}
                  {loan.purpose && ` for ${loan.purpose}`}
                </p>
                <p className="text-sm text-gray-500">
                  Out: {format(parseISO(loan.borrowedAt), 'MMM d, yyyy h:mm a')}
                  {loan.returnedAt &&
                    ` · Returned: ${format(parseISO(loan.returnedAt), 'MMM d, yyyy h:mm a')}`}
                </p>

                {!loan.returnedAt && (
                  <Can permission="inventory:edit">
                    <button
                      onClick={() => returnLoan(loan.id)}
                      className="mt-3 rounded bg-green-600 px-3 py-1 text-sm text-white hover:bg-green-700"
                    >
                      Mark returned
                    </button>
                  </Can>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}