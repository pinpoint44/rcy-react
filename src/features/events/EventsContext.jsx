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
      projectId: data.projectId || null,
      status: 'pending',
      ownerId: user.id,
      ownerName: user.name,
      attendance: {},
    }
    setEvents((prev) => [...prev, newEvent])
  }

  // Edit details. Done events are locked. A rejected event that gets
  // edited goes back to pending (it is being resubmitted).
  const updateEvent = (id, data) => {
    setEvents((prev) =>
      prev.map((e) =>
        e.id !== id || e.status === 'done'
          ? e
          : {
              ...e,
              ...data,
              description: data.description ?? '',
              projectId: data.projectId || null,
              status: e.status === 'rejected' ? 'pending' : e.status,
            },
      ),
    )
  }

  const setStatus = (id, status) => {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)))
  }

  // Used when a project is deleted: its events stay, but lose the link.
  const unlinkProject = (projectId) => {
    setEvents((prev) =>
      prev.map((e) => (e.projectId === projectId ? { ...e, projectId: null } : e)),
    )
  }

  // Attendance can only change while an event is approved (not done).
  const editAttendance = (id, change) => {
    setEvents((prev) =>
      prev.map((e) =>
        e.id === id && e.status === 'approved'
          ? { ...e, attendance: change(e.attendance ?? {}) }
          : e,
      ),
    )
  }

  // status = 'present' | 'late' | 'excused' | null (null = absent)
  const setMemberAttendance = (id, memberId, status) => {
    editAttendance(id, (att) => {
      const next = { ...att }
      if (status) next[memberId] = status
      else delete next[memberId]
      return next
    })
  }

  // Marks everyone in memberIds as present, but only if they have no status yet.
  const markUnmarkedPresent = (id, memberIds) => {
    editAttendance(id, (att) => {
      const next = { ...att }
      memberIds.forEach((m) => {
        if (!next[m]) next[m] = 'present'
      })
      return next
    })
  }

  const clearAttendance = (id) => {
    editAttendance(id, () => ({}))
  }

  return (
    <EventsContext.Provider
      value={{
        events,
        addEvent,
        updateEvent,
        setStatus,
        unlinkProject,
        setMemberAttendance,
        markUnmarkedPresent,
        clearAttendance,
      }}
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