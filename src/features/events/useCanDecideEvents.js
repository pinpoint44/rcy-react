import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../auth/AuthContext'
import { can } from '../../lib/permissions'
import { useRefetchOnFocus } from '../../hooks/useRefetchOnFocus'

// The database enforces this too. This only decides what the screens show.
export function useCanDecideEvents() {
  const { user } = useAuth()
  const [presidentActive, setPresidentActive] = useState(null) // null = not known yet

  const mayDecide = Boolean(user) && can(user.role, 'events:approve')
  const isFallback = mayDecide && user.role !== 'president'

  const check = useCallback(async () => {
    const { data, error } = await supabase.rpc('president_active')
    if (!error) setPresidentActive(Boolean(data))
  }, [])

  useEffect(() => {
    if (isFallback) check()
  }, [isFallback, check])

  useRefetchOnFocus(check, isFallback)

  if (!mayDecide) return { canDecide: false, waitingOnPresident: false }
  if (!isFallback) return { canDecide: true, waitingOnPresident: false }

  return {
    canDecide: presidentActive === false,
    waitingOnPresident: presidentActive === true,
  }
}