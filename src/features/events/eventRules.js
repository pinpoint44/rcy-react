import { todayInSchool } from '../../lib/schoolDate'

// Locked = done, or approved and past its lock date.
export const isLocked = (event) =>
  event.status === 'done' || isAutoLocked(event)

// Approved, but the editing period has ended.
export const isAutoLocked = (event) =>
  event.status === 'approved' && event.locksOn < todayInSchool()

// Past the lock date. A pending event in this state can't be approved.
export const isPastLockDate = (event) => event.locksOn < todayInSchool()