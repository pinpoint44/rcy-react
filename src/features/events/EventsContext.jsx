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
    }
    setEvents((prev) => [...prev, newEvent])
  }

  const setStatus = (id, status) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, status } : e)),
    )
  }

  return (
    <EventsContext.Provider value={{ events, addEvent, setStatus }}>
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