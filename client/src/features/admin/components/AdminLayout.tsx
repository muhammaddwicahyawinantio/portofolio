import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../api.js';
import { useAdminAuth } from '../useAdminAuth.js';
import { ToastProvider } from './ToastProvider.jsx';
import { AdminShell, useAdminTheme } from '../ui/index.js';
import '../ui/admin.css';

export function AdminLayout() {
  const { user, isLoading, isAuthenticated, logout } = useAdminAuth();
  const navigate = useNavigate();
  const { theme, palette, toggleTheme } = useAdminTheme();

  const overviewQuery = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: async () => (await adminApi.overview()).data,
    enabled: isAuthenticated,
  });

  if (isLoading) {
    return (
      <div
        data-theme={theme}
        data-palette={palette}
        className="adm flex items-center justify-center p-6"
      >
        <div className="adm-mesh" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="adm-pane px-6 py-4">
          <span className="adm-mono adm-muted text-xs uppercase tracking-wider">
            Verifying session...
          </span>
        </div>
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

  return (
    <ToastProvider>
      <AdminShell
        theme={theme}
        palette={palette}
        onToggleTheme={toggleTheme}
        userName={user?.name || 'Owner'}
        userRole={user?.role || 'OWNER'}
        badges={{
          pendingBookings: overviewQuery.data?.pendingBookings || 0,
        }}
        onLogout={handleLogout}
      >
        <Outlet />
      </AdminShell>
    </ToastProvider>
  );
}
