import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { friendlyError, NO_PERMISSION } from '../../lib/dbErrors'
import { useRefetchOnFocus } from '../../hooks/useRefetchOnFocus'
import { useAuth } from '../auth/AuthContext'
import { can } from '../../lib/permissions'

const AnnouncementsContext = createContext(null)

// The author or an Admin (announcements:manage) can delete or pin.
// The database enforces this too. This only decides which buttons to show.
export function canModify(user, announcement) {
  return (
    announcement.authorId === user.id || can(user.role, 'announcements:manage')
  )
}

const fromRow = (r) => ({
  id: r.id,
  title: r.title,
  body: r.body,
  pinned: r.pinned,
  authorId: r.author_id,
  authorName: r.author_name,
  authorRole: r.author_role,
  createdAt: r.created_at,
  editedAt: r.edited_at,
  editedByName: r.edited_by_name,
})

export function AnnouncementsProvider({ children }) {
  const { user } = useAuth()
  const userId = user?.id ?? null

  const [announcements, setAnnouncements] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const latest = useRef(0)
  const busy = useRef(false)

  const reload = useCallback(async () => {
    const requestId = ++latest.current
    const { data, error: err } = await supabase
      .from('announcements')
      .select(
        'id, title, body, pinned, author_id, author_name, author_role, created_at, edited_at, edited_by_name',
      )
      .order('created_at', { ascending: false })

    if (requestId !== latest.current) return

    if (err) setError('Could not load announcements. Please try again.')
    else {
      setAnnouncements(data.map(fromRow))
      setError('')
    }
    setLoaded(true)
  }, [])

  useEffect(() => {
    latest.current++
    setAnnouncements([])
    setLoaded(false)
    setError('')
    if (userId) reload()
  }, [userId, reload])

  useRefetchOnFocus(reload, Boolean(userId))

  const loading = Boolean(userId) && !loaded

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

  // The database fills in the author, role, and time.
  const addAnnouncement = (data) =>
    run(async () => {
      const { error: err } = await supabase.from('announcements').insert({
        title: data.title.trim(),
        body: data.body.trim(),
        pinned: Boolean(data.pinned),
      })

      if (err) {
        setError(friendlyError(err))
        return false
      }
      await reload()
      return true
    })

  // Admin only for the text. The database refuses anyone else.
  const updateAnnouncement = (id, data) =>
    run(async () => {
      const { data: rows, error: err } = await supabase
        .from('announcements')
        .update({
          title: data.title.trim(),
          body: data.body.trim(),
          pinned: Boolean(data.pinned),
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

  const togglePin = (id) =>
    run(async () => {
      const target = announcements.find((a) => a.id === id)
      if (!target) return false

      const { data: rows, error: err } = await supabase
        .from('announcements')
        .update({ pinned: !target.pinned })
        .eq('id', id)
        .select('id')

      if (err || !rows?.length) {
        setError(err ? friendlyError(err) : NO_PERMISSION)
        return false
      }
      await reload()
      return true
    })

  const removeAnnouncement = (id) =>
    run(async () => {
      const { data: rows, error: err } = await supabase
        .from('announcements')
        .delete()
        .eq('id', id)
        .select('id')

      if (err || !rows?.length) {
        setError(err ? friendlyError(err) : NO_PERMISSION)
        return false
      }
      await reload()
      return true
    })

  return (
    <AnnouncementsContext.Provider
      value={{
        announcements,
        loading,
        error,
        addAnnouncement,
        updateAnnouncement,
        removeAnnouncement,
        togglePin,
      }}
    >
      {children}
    </AnnouncementsContext.Provider>
  )
}

export function useAnnouncements() {
  return useContext(AnnouncementsContext)
}