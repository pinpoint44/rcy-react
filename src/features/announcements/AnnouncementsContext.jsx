import { createContext, useContext, useState } from 'react'
import { SEED_ANNOUNCEMENTS } from './announcementsData'
import { can } from '../../lib/permissions'

const AnnouncementsContext = createContext(null)

// The author or an Admin (announcements:manage) can delete or pin.
export function canModify(user, announcement) {
  return (
    announcement.authorId === user.id || can(user.role, 'announcements:manage')
  )
}

export function AnnouncementsProvider({ children }) {
  const [announcements, setAnnouncements] = useState(SEED_ANNOUNCEMENTS)

  // Returns false if this user isn't allowed to post.
  const addAnnouncement = (data, user) => {
    if (!can(user.role, 'announcements:post')) return false

    const post = {
      id: crypto.randomUUID(),
      title: data.title,
      body: data.body,
      pinned: Boolean(data.pinned),
      authorId: user.id,
      authorName: user.name,
      authorRole: user.role,
      createdAt: new Date().toISOString(),
    }
    setAnnouncements((prev) => [post, ...prev])
    return true
  }

  const removeAnnouncement = (id, user) => {
    const target = announcements.find((a) => a.id === id)
    if (!target || !canModify(user, target)) return false
    setAnnouncements((prev) => prev.filter((a) => a.id !== id))
    return true
  }

  const togglePin = (id, user) => {
    const target = announcements.find((a) => a.id === id)
    if (!target || !canModify(user, target)) return false
    setAnnouncements((prev) =>
      prev.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a)),
    )
    return true
  }

  return (
    <AnnouncementsContext.Provider
      value={{ announcements, addAnnouncement, removeAnnouncement, togglePin }}
    >
      {children}
    </AnnouncementsContext.Provider>
  )
}

export function useAnnouncements() {
  return useContext(AnnouncementsContext)
}