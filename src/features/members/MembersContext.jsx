import { createContext, useContext, useState } from 'react'
import { SEED_MEMBERS } from './membersData'

const MembersContext = createContext(null)

export function MembersProvider({ children }) {
  const [members, setMembers] = useState(SEED_MEMBERS)

  const addMember = (data) => {
    setMembers((prev) => [
      ...prev,
      { id: crypto.randomUUID(), ...data, contact: data.contact ?? '', status: 'active' },
    ])
  }

  const updateMember = (id, data) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...data, contact: data.contact ?? '' } : m)),
    )
  }

  const setActive = (id, active) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status: active ? 'active' : 'inactive' } : m)),
    )
  }

  return (
    <MembersContext.Provider value={{ members, addMember, updateMember, setActive }}>
      {children}
    </MembersContext.Provider>
  )
}

export function useMembers() {
  return useContext(MembersContext)
}