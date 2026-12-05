import ProjectDetailPage from './features/projects/ProjectDetailPage'
import EventDetailPage from './features/events/EventDetailPage'
import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import LoginPage from './features/auth/LoginPage'
import DashboardPage from './features/dashboard/DashboardPage'
import EventsPage from './features/events/EventsPage'
import ProjectsPage from './features/projects/ProjectsPage'
import InventoryPage from './features/inventory/InventoryPage'
import FilesPage from './features/files/FilesPage'
import MembersPage from './features/members/MembersPage'
import AdminPage from './features/admin/AdminPage'

const guard = (permission, page) => (
  <ProtectedRoute permission={permission}>{page}</ProtectedRoute>
)

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={guard('dashboard:view', <DashboardPage />)} />
        <Route path="events" element={guard('events:view', <EventsPage />)} />
        <Route path="events/:id" element={guard('events:view', <EventDetailPage />)} />
        <Route path="projects" element={guard('projects:view', <ProjectsPage />)} />
        <Route path="projects/:id" element={guard('projects:view', <ProjectDetailPage />)} />
        <Route path="inventory" element={guard('inventory:view', <InventoryPage />)} />
        <Route path="files" element={guard('files:view', <FilesPage />)} />
        <Route path="members" element={guard('members:view', <MembersPage />)} />
        <Route path="admin" element={guard('users:manage', <AdminPage />)} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}