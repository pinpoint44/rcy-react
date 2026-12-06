import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabaseConfigured = Boolean(url && key)

// null when the settings are missing, so the app can show a friendly
// message instead of a blank screen.
export const supabase = supabaseConfigured ? createClient(url, key) : null

// Development only: lets you test security rules from the browser console.
if (import.meta.env.DEV && supabase) {
  window.supabase = supabase
}