import { useEffect } from 'react'

export function useRefetchOnFocus(callback, enabled = true) {
  useEffect(() => {
    if (!enabled) return

    const onVisible = () => {
      if (document.visibilityState === 'visible') callback()
    }

    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [callback, enabled])
}