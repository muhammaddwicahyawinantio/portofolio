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
    expect(await screen.findByRole('heading', { name: /M\. Dwi Cahya/i })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('opens and closes Creative dropdown via click and Escape key', () => {
    renderAt('/about');
    const trigger = screen.getByRole('button', { name: /creative/i });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menuitem', { name: /game/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /3d/i })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('renders 404 route for unknown paths', () => {
    renderAt('/does-not-exist');
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });
});
