import { todayInSchool } from '../../lib/schoolDate'

// Approved, but the editing period (event date + grace days) has ended.
export const isAutoLocked = (event) =>
  event.status === 'approved' && event.locksOn < todayInSchool()

// Locked = done, or approved and past its lock date.
export const isLocked = (event) =>
  event.status === 'done' || isAutoLocked(event)

// Past the lock date (event date + grace days).
export const isPastLockDate = (event) => event.locksOn < todayInSchool()

// The event's own date has passed. A pending event in this state
// can't be approved, only rejected or given a new date.
export const isDatePassed = (event) => event.date < todayInSchool()