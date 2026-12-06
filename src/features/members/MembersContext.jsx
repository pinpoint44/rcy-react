import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { friendlyError, NO_PERMISSION } from '../../lib/dbErrors'
import { useRefetchOnFocus } from '../../hooks/useRefetchOnFocus'
import { useAuth } from '../auth/AuthContext'

const MembersContext = createContext(null)

const DUPLICATE_NAME = {
  '23505':
    'A member with this name already exists. If two students share a name, add a middle initial or nickname to tell them apart.',
}

const IN_USE = {
  '23503':
    "This member has records (such as attendance or tasks), so they can't be deleted. Deactivate them instead.",
}

// Turn a database row into the shape the screens already use.
const fromRow = (row) => {
  const c = Array.isArray(row.member_contacts) ? row.member_contacts[0] : row.member_contacts
  return {
    id: row.id,
    name: row.name,
    grade: row.grade,
    joinedAt: row.joined_at,
    status: row.status,
    contact: c?.contact ?? '', // empty for roles that can't read contacts
  }
}

export function MembersProvider({ children }) {
  const { user } = useAuth()
  const userId = user?.id ?? null

  const [members, setMembers] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const latest = useRef(0) // ignores out-of-date responses
  const busy = useRef(false) // blocks double-clicks on write actions

  const reload = useCallback(async () => {
    const requestId = ++latest.current
    const { data, error: err } = await supabase
      .from('members')
      .select('id, name, grade, joined_at, status, member_contacts(contact)')
      .order('name')

    if (requestId !== latest.current) return

    if (err) setError('Could not load members. Please try again.')
    else {
      setMembers(data.map(fromRow))
      setError('')
    }
    setLoaded(true)
  }, [])

  // Load when someone signs in, clear when they sign out.
  useEffect(() => {
    latest.current++
    setMembers([])
    setLoaded(false)
    setError('')
    if (userId) reload()
  }, [userId, reload])

  useRefetchOnFocus(reload, Boolean(userId))

  const loading = Boolean(userId) && !loaded

  // Runs one write at a time. Returns true on success, false on failure.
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

  const addMember = (data) =>
    run(async () => {
      const { data: row, error: err } = await supabase
        .from('members')
        .insert({
          name: data.name.trim(),
          grade: data.grade.trim(),
          joined_at: data.joinedAt,
        })
        .select('id')
        .single()

      if (err) {
        setError(friendlyError(err, DUPLICATE_NAME))
        return false
      }

      const contact = (data.contact ?? '').trim()
      if (contact) {
        const { error: cErr } = await supabase
          .from('member_contacts')
          .insert({ member_id: row.id, contact })
        if (cErr) setError('The member was added, but the contact could not be saved.')
      }

      await reload()
      return true
    })

  const updateMember = (id, data) =>
    run(async () => {
      const { data: rows, error: err } = await supabase
        .from('members')
        .update({
          name: data.name.trim(),
          grade: data.grade.trim(),
          joined_at: data.joinedAt,
        })
        .eq('id', id)
        .select('id')

      if (err || !rows?.length) {
        setError(err ? friendlyError(err, DUPLICATE_NAME) : NO_PERMISSION)
        return false
      }

      const { error: cErr } = await supabase
        .from('member_contacts')
        .upsert({ member_id: id, contact: (data.contact ?? '').trim() }, { onConflict: 'member_id' })
      if (cErr) setError('Saved, but the contact could not be updated.')

      await reload()
      return true
    })

  const setActive = (id, active) =>
    run(async () => {
      const { data: rows, error: err } = await supabase
        .from('members')
        .update({ status: active ? 'active' : 'inactive' })
        .eq('id', id)
        .select('id')

      if (err || !rows?.length) {
        setError(err ? friendlyError(err) : NO_PERMISSION)
        return false
      }

      await reload()
      return true
    })

  // Admin only. The database refuses anyone else.
  const deleteMember = (id) =>
    run(async () => {
      const { data: rows, error: err } = await supabase
        .from('members')
        .delete()
        .eq('id', id)
        .select('id')

      if (err || !rows?.length) {
        setError(err ? friendlyError(err, IN_USE) : NO_PERMISSION)
        return false
      }

      await reload()
      return true
    })

  return (
    <MembersContext.Provider
      value={{ members, loading, error, addMember, updateMember, setActive, deleteMember }}
    >
      {children}
    </MembersContext.Provider>
  )
}

export function useMembers() {
  return useContext(MembersContext)
}