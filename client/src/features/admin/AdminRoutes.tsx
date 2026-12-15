import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './components/AdminLayout.jsx';
import { AdminLoginPage } from './pages/AdminLoginPage.jsx';
import { AdminOverviewPage } from './pages/AdminOverviewPage.jsx';
import { AdminProjectsPage } from './pages/AdminProjectsPage.jsx';
import {
  AdminExperiencePage,
  AdminEducationPage,
  AdminSkillsPage,
  AdminCreativePage,
} from './pages/AdminCrudModules.jsx';
import { AdminBookingsPage } from './pages/AdminBookingsPage.jsx';
import { AdminAvailabilityPage } from './pages/AdminAvailabilityPage.jsx';
import { AdminChatbotPage } from './pages/AdminChatbotPage.jsx';
import { AdminMediaPage } from './pages/AdminMediaPage.jsx';
import { AdminSettingsPage } from './pages/AdminSettingsPage.jsx';
import { Admin3DAssetsPage } from './pages/Admin3DAssetsPage.jsx';
import { AdminMusicPage } from './pages/AdminMusicPage.jsx';

export default function AdminRoutes() {
  return (
    <Routes>
      <Route path="login" element={<AdminLoginPage />} />
      <Route element={<AdminLayout />}>
        <Route index element={<AdminOverviewPage />} />
        <Route path="works" element={<Navigate to="/admin/projects" replace />} />
        <Route path="projects" element={<AdminProjectsPage />} />
        <Route path="experience" element={<AdminExperiencePage />} />
        <Route path="education" element={<AdminEducationPage />} />
        <Route path="skills" element={<AdminSkillsPage />} />
        <Route path="creative" element={<AdminCreativePage />} />
        <Route path="3d-assets" element={<Admin3DAssetsPage />} />
        <Route path="music" element={<AdminMusicPage />} />
        <Route path="bookings" element={<AdminBookingsPage />} />
        <Route path="availability" element={<AdminAvailabilityPage />} />
        <Route path="chatbot" element={<AdminChatbotPage />} />
        <Route path="media" element={<AdminMediaPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>
    </Routes>
  );
}
