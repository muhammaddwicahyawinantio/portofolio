import type { ReactElement } from 'react';
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminLoginPage } from './pages/AdminLoginPage.jsx';
import { AdminProjectsPage } from './pages/AdminProjectsPage.jsx';
import { ToastProvider } from './components/ToastProvider.jsx';
import { adminApi } from './api.js';

vi.mock('./api.js', () => ({
  adminApi: {
    me: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    overview: vi.fn(),
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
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
});
