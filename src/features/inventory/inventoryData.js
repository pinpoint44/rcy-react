export const CATEGORIES = ['First Aid', 'Equipment', 'Uniforms', 'Supplies', 'Other']
export const CONDITIONS = ['Good', 'Fair', 'Needs repair']

export const SEED_ITEMS = [
  { id: 'i1', name: 'First Aid Kit', category: 'First Aid', total: 6, lowStockAt: 2, condition: 'Good' },
  { id: 'i2', name: 'Stretcher', category: 'Equipment', total: 2, lowStockAt: 1, condition: 'Fair' },
  { id: 'i3', name: 'RCY Vest', category: 'Uniforms', total: 20, lowStockAt: 5, condition: 'Good' },
  { id: 'i4', name: 'Triangular Bandage', category: 'First Aid', total: 30, lowStockAt: 10, condition: 'Good' },
]

export const SEED_LOANS = [
  {
    id: 'l1',
    itemId: 'i1',
    itemName: 'First Aid Kit',
    quantity: 2,
    borrower: 'Stan Steering',
    purpose: 'First Aid Training',
    borrowedAt: '2026-12-03T09:00:00.000Z',
    returnedAt: null,
  },
]

export const SEED_BAGS = [
  {
    id: 'b1',
    name: 'Event Bag A',
    notes: 'Standard kit for outdoor events',
    assignedTo: 'm1',
    contents: [
      { itemId: 'i4', quantity: 5 },
      { itemId: 'i3', quantity: 2 },
    ],
  },
]