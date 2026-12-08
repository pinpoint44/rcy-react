import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { friendlyError, NO_PERMISSION } from '../../lib/dbErrors'
import { useRefetchOnFocus } from '../../hooks/useRefetchOnFocus'
import { useAuth } from '../auth/AuthContext'
import { can } from '../../lib/permissions'

const EventsContext = createContext(null)

const NOT_SAVED =
  "That change wasn't saved. The event may be locked, or you may not have permission."

const SELECT =
  'id, title, event_date, event_time, location, description, status, owner_id, owner_name, project_id, locks_on, decided_by_name, decided_by_role, decided_at, edited_by_name, edited_at, event_attendance(member_id, status)'

// Rows of { member_id, status } become { [memberId]: status }.
// A member with no row is absent.
const toAttendance = (rows) =>
  Object.fromEntries((rows ?? []).map((r) => [r.member_id, r.status]))

const fromRow = (r) => ({
  id: r.id,
  title: r.title,
  date: r.event_date,
  time: r.event_time.slice(0, 5),
  location: r.location,
  description: r.description,
  status: r.status,
  ownerId: r.owner_id,
  ownerName: r.owner_name,
  locksOn: r.locks_on,
  decidedByName: r.decided_by_name,
  decidedByRole: r.decided_by_role,
  decidedAt: r.decided_at,
  editedByName: r.edited_by_name,
  editedAt: r.edited_at,
  projectId: r.project_id, // linking events to projects returns in Phase 4
  attendance: toAttendance(r.event_attendance),
})

export function EventsProvider({ children }) {
  const { user } = useAuth()
  const userId = user?.id ?? null

  const [events, setEvents] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const latest = useRef(0) // ignores out-of-date responses
  const busy = useRef(false) // blocks double-clicks on event actions
  const attSeq = useRef({}) // same idea, per event, for attendance

  const reload = useCallback(async () => {
    const requestId = ++latest.current
    const { data, error: err } = await supabase
      .from('events')
      .select(SELECT)
      .order('event_date')
      .order('event_time')

    if (requestId !== latest.current) return

    if (err) setError('Could not load events. Please try again.')
    else {
      setEvents(data.map(fromRow))
      setError('')
    }
    setLoaded(true)
  }, [])

  useEffect(() => {
    latest.current++
    setEvents([])
    setLoaded(false)
    setError('')
    if (userId) reload()
  }, [userId, reload])

  useRefetchOnFocus(reload, Boolean(userId))

  const loading = Boolean(userId) && !loaded

  // Runs one event action at a time. Returns true on success.
  const run = async (action) => {
    if (busy.current) return false
    busy.current = true
    setError('')
    try {
      return await action()
    } finally {
      busy.current = false
    }
  }

  // ---------- Events ----------

  // The database fills in the owner and sets the status to pending.
  const addEvent = (data) =>
    run(async () => {
      const { error: err } = await supabase.from('events').insert({
        title: data.title.trim(),
        event_date: data.date,
        event_time: data.time,
        location: data.location.trim(),
        description: (data.description ?? '').trim(),
        project_id: data.projectId || null,
      })

      if (err) {
        setError(friendlyError(err))
        return false
      }
      await reload()
      return true
    })

  // Locked events are refused by the database. A rejected event goes
  // back to pending, and an edit after approval is recorded.
  const updateEvent = (id, data) =>
    run(async () => {
      const { data: rows, error: err } = await supabase
        .from('events')
        .update({
          title: data.title.trim(),
          event_date: data.date,
          event_time: data.time,
          location: data.location.trim(),
          description: (data.description ?? '').trim(),
          project_id: data.projectId || null,
        })
        .eq('id', id)
        .select('id')

      if (err || !rows?.length) {
        setError(err ? friendlyError(err) : NO_PERMISSION)
        return false
      }
      await reload()
      return true
    })

  // Approve, reject, or mark done. The database checks who may do which,
  // and records who approved or rejected.
  const setStatus = (id, status) =>
    run(async () => {
      const { data: rows, error: err } = await supabase
        .from('events')
        .update({ status })
        .eq('id', id)
        .select('id')

      if (err || !rows?.length) {
        setError(err ? friendlyError(err) : NO_PERMISSION)
        return false
      }
      await reload()
      return true
    })

  // Admin only. Works for finished and auto-locked events, and gives
  // a fresh editing period.
  const reopenEvent = (id) =>
    run(async () => {
      const { error: err } = await supabase.rpc('reopen_event', { p_event_id: id })

      if (err) {
        setError(friendlyError(err))
        return false
      }
      await reload()
      return true
    })

  // Events and projects are linked again in Phase 4. Until then this does
  // nothing, but the project page still calls it when a project is deleted.
  const unlinkProject = () => {}

  // ---------- Attendance ----------

  // Reads one event's attendance straight from the database.
  const loadAttendance = async (eventId) => {
    const seq = (attSeq.current[eventId] = (attSeq.current[eventId] ?? 0) + 1)

    const { data, error: err } = await supabase
      .from('event_attendance')
      .select('member_id, status')
      .eq('event_id', eventId)

    if (err || seq !== attSeq.current[eventId]) return null

    const attendance = toAttendance(data)
    setEvents((prev) =>
      prev.map((e) => (e.id === eventId ? { ...e, attendance } : e)),
    )
    return attendance
  }

  // Attendance changes skip the single-action gate, so quick clicks on
  // different members all go through. After each one we re-read the truth
  // from the database and check that the change really happened.
  const changeAttendance = async (eventId, call, verify) => {
    setError('')
    const { error: err } = await call()

    if (err) {
      setError(friendlyError(err, { '42501': NOT_SAVED }))
      await loadAttendance(eventId)
      return false
    }

    const attendance = await loadAttendance(eventId)
    if (attendance && !verify(attendance)) {
      setError(NOT_SAVED)
      return false
    }
    return true
  }

  // status = 'present' | 'late' | 'excused' | null (null means absent)
  const setMemberAttendance = (eventId, memberId, status) =>
    changeAttendance(
      eventId,
      () =>
        status
          ? supabase.rpc('set_attendance', {
              p_event_id: eventId,
              p_member_id: memberId,
              p_status: status,
            })
          : supabase.rpc('unmark_attendance', {
              p_event_id: eventId,
              p_member_id: memberId,
            }),
      (attendance) => (attendance[memberId] ?? null) === (status ?? null),
    )

  // Marks every active member who has no status yet as present.
  const markUnmarkedPresent = (eventId) =>
    changeAttendance(
      eventId,
      () => supabase.rpc('mark_unmarked_present', { p_event_id: eventId }),
      () => true,
    )

  const clearAttendance = (eventId) =>
    changeAttendance(
      eventId,
      () => supabase.rpc('clear_attendance', { p_event_id: eventId }),
      (attendance) => Object.keys(attendance).length === 0,
    )

  return (
    <EventsContext.Provider
      value={{
        events,
        loading,
        error,
        addEvent,
        updateEvent,
        setStatus,
        reopenEvent,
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

// The database already hides events a person may not see. This check only
// keeps the screens tidy.
export function canSeeEvent(user, event) {
  if (event.status === 'approved' || event.status === 'done') return true
  return event.ownerId === user.id || can(user.role, 'events:viewPending')
}