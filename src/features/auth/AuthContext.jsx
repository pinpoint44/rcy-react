import { createContext, useContext, useState } from 'react'
import { DEMO_USERS } from './users'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [userId, setUserId] = useState(() => sessionStorage.getItem('demoUserId'))

  const user = DEMO_USERS.find((u) => u.id === userId) ?? null

  const login = (id) => {
    sessionStorage.setItem('demoUserId', id)
    setUserId(id)
  }

  const logout = () => {
    sessionStorage.removeItem('demoUserId')
    setUserId(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}