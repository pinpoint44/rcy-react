import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './features/auth/AuthContext'
import { MembersProvider } from './features/members/MembersContext'
import { AnnouncementsProvider } from './features/announcements/AnnouncementsContext'
import { ProjectsProvider } from './features/projects/ProjectsContext'
import { EventsProvider } from './features/events/EventsContext'
import { InventoryProvider } from './features/inventory/InventoryContext'
import App from './App'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <MembersProvider>
          <AnnouncementsProvider>
            <ProjectsProvider>
              <EventsProvider>
                <InventoryProvider>
                  <App />
                </InventoryProvider>
              </EventsProvider>
            </ProjectsProvider>
          </AnnouncementsProvider>
        </MembersProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)