import type { ReactElement } from 'react';
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminLoginPage } from './pages/AdminLoginPage.jsx';
import { AdminProjectsPage } from './pages/AdminProjectsPage.jsx';
import { AdminOverviewPage } from './pages/AdminOverviewPage.jsx';
import { AdminChatbotPage } from './pages/AdminChatbotPage.jsx';
import { AdminShell } from './ui/index.js';
import { ToastProvider } from './components/ToastProvider.jsx';
import { adminApi } from './api.js';

vi.mock('./api.js', () => ({
  adminApi: {
    me: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    overview: vi.fn(),
    analyticsSummary: vi.fn(),
    analyticsTimeseries: vi.fn(),
    analyticsTopPages: vi.fn(),
    analyticsCountries: vi.fn(),
    analyticsRealtime: vi.fn(),
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    listChatSessions: vi.fn(),
    getChatSessionDetail: vi.fn(),
    deleteChatSession: vi.fn(),
    clearChatSessions: vi.fn(),
  },
}));

function renderWithQuery(ui: ReactElement, initialRoute = '/admin/login') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={[initialRoute]}>{ui}</MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('AdminLoginPage', () => {
  it('renders monochrome login card and toggles password visibility', async () => {
    (adminApi.me as unknown as Mock).mockRejectedValueOnce(new Error('Unauthorized'));

    renderWithQuery(
      <Routes>
        <Route path="/admin/login" element={<AdminLoginPage />} />
      </Routes>
    );

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    const pwInput = screen.getByLabelText(/password/i);
    expect(pwInput).toHaveAttribute('type', 'password');

    fireEvent.click(screen.getByRole('button', { name: /show/i }));
    expect(pwInput).toHaveAttribute('type', 'text');
  });
});

describe('AdminProjectsPage', () => {
  it('renders project rows and opens slide-over drawer on + New project', async () => {
    (adminApi.list as unknown as Mock).mockResolvedValueOnce({
      data: [
        {
          _id: '507f1f77bcf86cd799439011',
          title: 'Demo Project',
          slug: 'demo-project',
          summary: 'A clean test summary',
          category: 'web-app',
          year: 2026,
          order: 1,
          status: 'published',
        },
      ],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
      error: null,
    });

    renderWithQuery(<AdminProjectsPage />, '/admin/projects');

    expect(await screen.findByText('Demo Project')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /\+ new project/i }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText('NEW PROJECT')).toBeInTheDocument();
  });

  it('opens edit sheet and delete confirmation dialog cleanly', async () => {
    (adminApi.list as unknown as Mock).mockResolvedValue({
      data: [
        {
          _id: '507f1f77bcf86cd799439011',
          title: 'Demo Project',
          slug: 'demo-project',
          summary: 'A clean test summary',
          category: 'web-app',
          year: 2026,
          order: 1,
          status: 'published',
        },
      ],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
      error: null,
    });
    (adminApi.remove as unknown as Mock).mockResolvedValueOnce({ data: { deleted: true } });

    renderWithQuery(<AdminProjectsPage />, '/admin/projects');

    expect(await screen.findByText('Demo Project')).toBeInTheDocument();

    // Open Edit Sheet
    fireEvent.click(screen.getByRole('button', { name: /^edit$/i }));
    const editDialog = screen.getByRole('dialog');
    expect(within(editDialog).getByText('EDIT PROJECT')).toBeInTheDocument();
    fireEvent.click(within(editDialog).getByRole('button', { name: /close/i }));

    // Open Delete ConfirmDialog
    fireEvent.click(screen.getByRole('button', { name: /^del$/i }));
    const alertDialog = screen.getByRole('alertdialog');
    expect(within(alertDialog).getByText(/delete project/i)).toBeInTheDocument();
    fireEvent.click(within(alertDialog).getByRole('button', { name: /^delete$/i }));
    await waitFor(() => {
      expect(adminApi.remove).toHaveBeenCalledWith('projects', '507f1f77bcf86cd799439011');
    });
  });
});

describe('AdminShell Navigation Menu', () => {
  it('opens grouped sections sheet from TopBar Menu button on mobile', () => {
    renderWithQuery(
      <AdminShell
        theme="light"
        palette="mono"
        onToggleTheme={vi.fn()}
        userName="Dwi"
        userRole="OWNER"
        badges={{ pendingBookings: 1 }}
        onLogout={vi.fn()}
      >
        <div>Body</div>
      </AdminShell>,
      '/admin/projects'
    );

    const menuBtn = screen.getByRole('button', { name: /open admin menu/i });
    fireEvent.click(menuBtn);

    const sheet = screen.getByRole('dialog', { name: /admin sections/i });
    expect(within(sheet).getByText(/dashboard & work/i)).toBeInTheDocument();
    expect(within(sheet).getByText(/system/i)).toBeInTheDocument();
    expect(within(sheet).getByRole('button', { name: /settings/i })).toBeInTheDocument();
  });
});

describe('AdminOverviewPage + GA4 Analytics', () => {
  it('shows unconfigured message when GA env vars are not set', async () => {
    (adminApi.overview as unknown as Mock).mockResolvedValueOnce({
      data: { totalProjects: 6, pendingBookings: 1, chatsThisWeek: 4 },
    });
    (adminApi.analyticsSummary as unknown as Mock).mockResolvedValueOnce({
      data: { configured: false, range: '7d', metrics: null },
    });
    (adminApi.analyticsTimeseries as unknown as Mock).mockResolvedValueOnce({
      data: { configured: false, range: '7d', points: [] },
    });
    (adminApi.analyticsTopPages as unknown as Mock).mockResolvedValueOnce({
      data: { configured: false, range: '7d', pages: [] },
    });
    (adminApi.analyticsCountries as unknown as Mock).mockResolvedValueOnce({
      data: { configured: false, range: '7d', countries: [] },
    });
    (adminApi.analyticsRealtime as unknown as Mock).mockResolvedValueOnce({
      data: { configured: false, activeUsers: 0 },
    });

    renderWithQuery(<AdminOverviewPage />, '/admin');

    expect(await screen.findByText('Analytics belum dikonfigurasi')).toBeInTheDocument();
    expect(screen.getByText('TOTAL PROJECTS')).toBeInTheDocument();
  });

  it('renders GA4 metrics, LIVE NOW badge, top pages, and top countries when configured', async () => {
    (adminApi.overview as unknown as Mock).mockResolvedValueOnce({
      data: { totalProjects: 6, pendingBookings: 0, chatsThisWeek: 2 },
    });
    (adminApi.analyticsSummary as unknown as Mock).mockResolvedValue({
      data: {
        configured: true,
        range: '7d',
        metrics: {
          activeUsers: { value: 142, delta: 18 },
          sessions: { value: 210, delta: 12 },
          screenPageViews: { value: 530, delta: -4 },
          averageSessionDuration: { value: 125, delta: 5 },
          bounceRate: { value: 41.2, delta: -3 },
        },
      },
    });
    (adminApi.analyticsTimeseries as unknown as Mock).mockResolvedValue({
      data: {
        configured: true,
        range: '7d',
        points: [
          { date: '2026-12-14', pageViews: 120, activeUsers: 45 },
          { date: '2026-12-15', pageViews: 150, activeUsers: 52 },
        ],
      },
    });
    (adminApi.analyticsTopPages as unknown as Mock).mockResolvedValue({
      data: {
        configured: true,
        range: '7d',
        pages: [{ pagePath: '/works', views: 220 }],
      },
    });
    (adminApi.analyticsCountries as unknown as Mock).mockResolvedValue({
      data: {
        configured: true,
        range: '7d',
        countries: [{ country: 'Indonesia', activeUsers: 98 }],
      },
    });
    (adminApi.analyticsRealtime as unknown as Mock).mockResolvedValue({
      data: { configured: true, activeUsers: 3 },
    });

    renderWithQuery(<AdminOverviewPage />, '/admin');

    expect(await screen.findByText('LIVE NOW')).toBeInTheDocument();
    expect(await screen.findByText('ACTIVE USERS')).toBeInTheDocument();
    expect(await screen.findByText('/works')).toBeInTheDocument();
    expect(await screen.findByText('Indonesia')).toBeInTheDocument();
  });
});

describe('AdminChatbotPage', () => {
  it('switches to Chat Logs tab, renders session IP/location/KB badge, and opens conversation drawer', async () => {
    (adminApi.list as unknown as Mock).mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
      error: null,
    });

    (adminApi.listChatSessions as unknown as Mock).mockResolvedValue({
      data: [
        {
          _id: 'sess-doc-1',
          sessionId: 'sess-abc-123',
          ip: '203.0.113.5',
          country: 'ID',
          region: 'KS',
          city: 'Banjarmasin',
          messageCount: 2,
          kbCount: 1,
          assistantCount: 1,
          usedKnowledge: true,
          lastMessageAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        },
      ],
      meta: {
        page: 1,
        limit: 12,
        total: 1,
        totalPages: 1,
        retentionDays: 30,
        countries: ['ID'],
      },
      error: null,
    });

    (adminApi.getChatSessionDetail as unknown as Mock).mockResolvedValue({
      data: {
        session: {
          sessionId: 'sess-abc-123',
          ip: '203.0.113.5',
          country: 'ID',
          region: 'KS',
          city: 'Banjarmasin',
          lastMessageAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        },
        messages: [
          {
            _id: 'm1',
            sessionId: 'sess-abc-123',
            role: 'user',
            content: 'What stack does Dwi use?',
            usedKnowledge: false,
            sources: [],
            createdAt: new Date().toISOString(),
          },
          {
            _id: 'm2',
            sessionId: 'sess-abc-123',
            role: 'assistant',
            content: 'Dwi uses React and Node.js.',
            usedKnowledge: true,
            sources: [{ id: 'kb-1', title: 'Core Tech Stack', category: 'Tech' }],
            latencyMs: 120,
            createdAt: new Date().toISOString(),
          },
        ],
      },
      error: null,
    });

    renderWithQuery(<AdminChatbotPage />, '/admin/chatbot');

    const logsTab = await screen.findByRole('tab', { name: /chat logs/i });
    fireEvent.click(logsTab);

    expect(await screen.findByText('203.0.113.5')).toBeInTheDocument();
    expect(screen.getByText(/Banjarmasin, ID/i)).toBeInTheDocument();
    expect(screen.getByText(/Log dihapus otomatis setiap 30 hari/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText('203.0.113.5'));
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('What stack does Dwi use?')).toBeInTheDocument();
    expect(within(dialog).getByText('Dwi uses React and Node.js.')).toBeInTheDocument();
    expect(within(dialog).getByText(/Core Tech Stack/i)).toBeInTheDocument();
  });
});
