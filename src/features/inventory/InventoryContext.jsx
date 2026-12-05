import { createContext, useContext, useState } from 'react'
import { SEED_ITEMS, SEED_LOANS } from './inventoryData'

const InventoryContext = createContext(null)

export function InventoryProvider({ children }) {
  const [items, setItems] = useState(SEED_ITEMS)
  const [loans, setLoans] = useState(SEED_LOANS)

  // Available = total minus everything currently out on loan.
  const getAvailable = (item) => {
    const out = loans
      .filter((l) => l.itemId === item.id && !l.returnedAt)
      .reduce((sum, l) => sum + l.quantity, 0)
    return item.total - out
  }

  const isLowStock = (item) => getAvailable(item) <= item.lowStockAt

  const addItem = (data) => {
    setItems((prev) => [...prev, { id: crypto.randomUUID(), ...data }])
  }

  const borrowItem = (item, data) => {
    const loan = {
      id: crypto.randomUUID(),
      itemId: item.id,
      itemName: item.name,
      quantity: data.quantity,
      borrower: data.borrower,
      purpose: data.purpose ?? '',
      borrowedAt: new Date().toISOString(),
      returnedAt: null,
    }
    setLoans((prev) => [loan, ...prev])
  }

  const returnLoan = (loanId) => {
    setLoans((prev) =>
      prev.map((l) =>
        l.id === loanId ? { ...l, returnedAt: new Date().toISOString() } : l,
      ),
    )
  }

  return (
    <InventoryContext.Provider
      value={{ items, loans, getAvailable, isLowStock, addItem, borrowItem, returnLoan }}
    >
      {children}
    </InventoryContext.Provider>
  )
}

export function useInventory() {
  return useContext(InventoryContext)
}