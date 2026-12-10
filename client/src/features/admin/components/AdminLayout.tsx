import { useState } from 'react';
import { Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import { adminApi } from '../api.js';
import { useAdminAuth } from '../useAdminAuth.js';
import { ToastProvider } from './ToastProvider.jsx';

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/projects', label: 'Projects' },
  { to: '/admin/experience', label: 'Experience' },
  { to: '/admin/education', label: 'Education' },
  { to: '/admin/skills', label: 'Skills' },
  { to: '/admin/creative', label: 'Creative' },
  { to: '/admin/messages', label: 'Messages', badgeKey: 'unreadMessages' },
  { to: '/admin/bookings', label: 'Bookings', badgeKey: 'pendingBookings' },
  { to: '/admin/availability', label: 'Availability' },
  { to: '/admin/chatbot', label: 'Chatbot' },
  { to: '/admin/media', label: 'Media' },
  { to: '/admin/settings', label: 'Settings' },
];

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, isLoading, isAuthenticated, logout } = useAdminAuth();
  const navigate = useNavigate();

  const overviewQuery = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: async () => (await adminApi.overview()).data,
    enabled: isAuthenticated,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg text-ink flex items-center justify-center">
        <span className="type-mono-sm uppercase text-gray-700">Verifying session...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  async function handleLogout() {
    await logout();
    navigate('/admin/login', { replace: true });
  }

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="flex flex-col">
        <div className="h-16 px-4 border-b border-line flex items-center justify-between">
          <span className="font-display text-xl font-semibold text-ink tracking-tight">
            DC Admin
          </span>
          <span className="type-mono-sm uppercase text-gray-700">CMS</span>
        </div>

        <nav aria-label="Admin navigation" className="p-3 flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const badgeCount = item.badgeKey ? overviewQuery.data?.[item.badgeKey] || 0 : 0;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center justify-between gap-3 px-3 py-2 rounded-sm text-sm font-medium transition-colors duration-150',
                    isActive
                      ? 'bg-ink text-bg'
                      : 'text-gray-700 hover:bg-bg hover:text-ink'
                  )
                }
              >
                <span>{item.label}</span>
                {badgeCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-ink text-bg border border-dark-outline type-mono-sm">
                    {badgeCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-line flex items-center justify-between gap-2">
        <div className="min-w-0 flex flex-col">
          <span className="text-sm font-medium text-ink truncate">{user?.name || 'Owner'}</span>
          <span className="type-mono-sm uppercase text-gray-700">{user?.role || 'OWNER'}</span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="px-3 py-1 rounded-full border border-line type-mono-sm uppercase text-ink hover:bg-ink hover:text-bg transition-colors duration-150 shrink-0"
        >
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <ToastProvider>
      <div className="min-h-screen flex bg-bg text-ink">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-60 shrink-0 bg-surface border-r border-line flex-col sticky top-0 h-screen">
          {sidebarContent}
        </aside>

        {/* Mobile Drawer Sidebar */}
        {sidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div
              aria-hidden="true"
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-ink/40"
            />
            <aside className="relative z-10 w-64 bg-surface border-r border-line h-full">
              {sidebarContent}
            </aside>
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col">
          {/* Mobile top bar */}
          <header className="lg:hidden h-14 px-4 bg-surface border-b border-line flex items-center justify-between">
            <span className="font-display text-lg font-semibold text-ink">DC Admin</span>
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="px-3 py-1 rounded-full border border-line type-mono-sm uppercase text-ink"
            >
              Menu
            </button>
          </header>

          <main className="flex-1 min-w-0 p-gutter-md lg:p-gutter-lg">
            <Outlet />
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
