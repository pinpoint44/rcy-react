import { createContext, useContext, useState } from 'react'
import { SEED_ITEMS, SEED_LOANS, SEED_BAGS } from './inventoryData'

const InventoryContext = createContext(null)

export function InventoryProvider({ children }) {
  const [items, setItems] = useState(SEED_ITEMS)
  const [loans, setLoans] = useState(SEED_LOANS)
  const [bags, setBags] = useState(SEED_BAGS)

  // ---------- Derived numbers ----------

  // Out on loan.
  const getOut = (item) =>
    loans
      .filter((l) => l.itemId === item.id && !l.returnedAt)
      .reduce((sum, l) => sum + l.quantity, 0)

  // Sitting inside any bag.
  const getInBags = (item) =>
    bags.reduce(
      (sum, bag) =>
        sum +
        bag.contents
          .filter((c) => c.itemId === item.id)
          .reduce((s, c) => s + c.quantity, 0),
      0,
    )

  // Not in the storeroom: on loan or in a bag.
  const getInUse = (item) => getOut(item) + getInBags(item)

  const getAvailable = (item) => item.total - getInUse(item)

  const isLowStock = (item) => getAvailable(item) <= item.lowStockAt

  // ---------- Items ----------

  const addItem = (data) => {
    setItems((prev) => [...prev, { id: crypto.randomUUID(), ...data }])
  }

  const updateItem = (id, data) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...data } : i)))
    setLoans((prev) =>
      prev.map((l) => (l.itemId === id ? { ...l, itemName: data.name } : l)),
    )
  }

  // Returns true if deleted, false if blocked.
  const deleteItem = (id) => {
    const item = items.find((i) => i.id === id)
    if (!item || getInUse(item) > 0) return false
    setItems((prev) => prev.filter((i) => i.id !== id))
    return true
  }

  // ---------- Loans ----------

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

  // ---------- Bags ----------

  const addBag = (data) => {
    setBags((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: data.name,
        notes: data.notes ?? '',
        assignedTo: null,
        contents: [],
      },
    ])
  }

  const updateBag = (id, data) => {
    setBags((prev) =>
      prev.map((b) =>
        b.id === id ? { ...b, name: data.name, notes: data.notes ?? '' } : b,
      ),
    )
  }

  // Only empty bags can be deleted. Returns true if deleted.
  const deleteBag = (id) => {
    const bag = bags.find((b) => b.id === id)
    if (!bag || bag.contents.length > 0) return false
    setBags((prev) => prev.filter((b) => b.id !== id))
    return true
  }

  // Returns false if that member already holds a different bag.
  const assignBag = (id, memberId) => {
  if (memberId) {
    const alreadyHolding = bags.find(
      (b) => b.assignedTo === memberId && b.id !== id,
    )
    if (alreadyHolding) return false
  }

  setBags((prev) =>
    prev.map((b) => (b.id === id ? { ...b, assignedTo: memberId || null } : b)),
  )
  return true
  }

  // Returns false if there isn't enough in the storeroom.
  const addToBag = (bagId, itemId, quantity) => {
    const item = items.find((i) => i.id === itemId)
    if (!item || quantity < 1 || quantity > getAvailable(item)) return false

    setBags((prev) =>
      prev.map((bag) => {
        if (bag.id !== bagId) return bag
        const existing = bag.contents.find((c) => c.itemId === itemId)
        const contents = existing
          ? bag.contents.map((c) =>
              c.itemId === itemId ? { ...c, quantity: c.quantity + quantity } : c,
            )
          : [...bag.contents, { itemId, quantity }]
        return { ...bag, contents }
      }),
    )
    return true
  }

  const removeFromBag = (bagId, itemId, quantity) => {
    setBags((prev) =>
      prev.map((bag) =>
        bag.id !== bagId
          ? bag
          : {
              ...bag,
              contents: bag.contents
                .map((c) =>
                  c.itemId === itemId ? { ...c, quantity: c.quantity - quantity } : c,
                )
                .filter((c) => c.quantity > 0),
            },
      ),
    )
  }

  return (
    <InventoryContext.Provider
      value={{
        items,
        loans,
        bags,
        getOut,
        getInBags,
        getInUse,
        getAvailable,
        isLowStock,
        addItem,
        updateItem,
        deleteItem,
        borrowItem,
        returnLoan,
        addBag,
        updateBag,
        deleteBag,
        assignBag,
        addToBag,
        removeFromBag,
      }}
    >
      {children}
    </InventoryContext.Provider>
  )
}

export function useInventory() {
  return useContext(InventoryContext)
}