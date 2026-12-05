import { createContext, useContext, useEffect, useState } from 'react'
import { supabase, supabaseConfigured } from '../../lib/supabaseClient'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // undefined = still checking, null = signed out, object = signed in
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState('')

  // Track the Supabase session.
  useEffect(() => {
    if (!supabaseConfigured) return

    supabase.auth.getSession().then(({ data }) => setSession(data.session))

    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // Load this person's role whenever the signed-in user changes.
  const userId = session === undefined ? undefined : (session?.user?.id ?? null)

  useEffect(() => {
    if (!supabaseConfigured || userId === undefined) return

    setProfile(null)
    setProfileError('')
    if (userId === null) return

    let cancelled = false

    supabase
      .from('profiles')
      .select('id, full_name, role, active')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) {
          setProfileError('Could not load your profile. Please try again.')
        } else if (!data || !data.active) {
          setProfileError(
            'Your account is not set up for this system yet. Ask the Admin to give you a role.',
          )
        } else {
          setProfile(data)
        }
      })

    return () => {
      cancelled = true
    }
  }, [userId])

  // Returns an error message, or null on success.
  const login = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error ? 'Incorrect email or password.' : null
  }

  const logout = async () => {
    await supabase.auth.signOut()
  }

  if (!supabaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md rounded-lg bg-white p-6 shadow">
          <h1 className="text-xl font-bold text-red-700">Supabase isn't set up yet</h1>
          <p className="mt-2 text-sm text-gray-700">
            Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to
            your <code>.env.local</code> file, then restart <code>npm run dev</code>.
          </p>
        </div>
      </div>
    )
  }

  const user = profile
    ? { id: profile.id, name: profile.full_name, role: profile.role }
    : null

  // Still loading while we check the session, or while a signed-in
  // person's profile is on its way.
  const loading = session === undefined || (Boolean(session) && !profile && !profileError)

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, profileError }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}