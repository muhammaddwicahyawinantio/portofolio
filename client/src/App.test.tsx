import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppRouter } from './app/Router.jsx';

function renderAt(initialEntry = '/') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRouter />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Phase 0 shell & routing', () => {
  it('renders landing route with semantic landmarks and skip link', async () => {
    renderAt('/');
    expect(screen.getByRole('link', { name: /skip to content/i })).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: /M\. Dwi Cahya/i }, { timeout: 10000 })
    ).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('opens and closes Creative submenu via focus and Escape key', () => {
    renderAt('/about');
    const trigger = screen.getByRole('link', { name: /^creative/i });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.focus(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: /\/game/i })).toHaveAttribute('href', '/game');
    expect(screen.getByRole('link', { name: /\/3d/i })).toHaveAttribute('href', '/3d');

    const nav = screen.getByRole('navigation', { name: 'Primary' });
    fireEvent.keyDown(nav, { key: 'Escape' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('renders 404 route for unknown paths', () => {
    renderAt('/does-not-exist');
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });

  it('redirects legacy /creative/3d to /3d', async () => {
    renderAt('/creative/3d');
    expect(await screen.findByText(/05 \/ 3D LAB/i, {}, { timeout: 4000 })).toBeInTheDocument();
  });

  it('redirects legacy /creative/game to /game', async () => {
    renderAt('/creative/game');
    expect(await screen.findByText(/06 \/ ARCADE LAB/i, {}, { timeout: 4000 })).toBeInTheDocument();
  });
});
