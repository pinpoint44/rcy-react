import { createContext, useContext, useState } from 'react'
import { SEED_EVENTS } from './eventsData'
import { can } from '../../lib/permissions'

const EventsContext = createContext(null)

export function EventsProvider({ children }) {
  const [events, setEvents] = useState(SEED_EVENTS)

  const addEvent = (data, user) => {
    const newEvent = {
      id: crypto.randomUUID(),
      ...data,
      status: 'pending',
      ownerId: user.id,
      ownerName: user.name,
      attendees: [],
    }
    setEvents((prev) => [...prev, newEvent])
  }

  const setStatus = (id, status) => {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)))
  }

  // Replace the whole attendee list (used by "mark all" and "clear").
  const setAttendees = (id, memberIds) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, attendees: memberIds } : e)),
    )
  }

  // Tick or untick one member.
  const toggleAttendee = (id, memberId) => {
    setEvents((prev) =>
      prev.map((e) => {
        if (e.id !== id) return e
        const current = e.attendees ?? []
        return {
          ...e,
          attendees: current.includes(memberId)
            ? current.filter((m) => m !== memberId)
            : [...current, memberId],
        }
      }),
    )
  }

  return (
    <EventsContext.Provider
      value={{ events, addEvent, setStatus, setAttendees, toggleAttendee }}
    >
      {children}
    </EventsContext.Provider>
  )
}

export function useEvents() {
  return useContext(EventsContext)
}

// Approved/done events are public to all officers.
// Pending/rejected ones are visible to the creator and to roles
// with the events:viewPending permission.
export function canSeeEvent(user, event) {
  if (event.status === 'approved' || event.status === 'done') return true
  return event.ownerId === user.id || can(user.role, 'events:viewPending')
}