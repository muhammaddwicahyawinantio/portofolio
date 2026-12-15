import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import ThreeDPage from './ThreeDPage.jsx';

vi.mock('./api.js', () => ({
  usePublicAssets3D: () => ({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    data: [
      {
        _id: '1',
        title: 'Monolith Automaton',
        slug: 'monolith-automaton',
        description: 'Character rig',
        category: 'Characters',
        tags: ['rig'],
        glbUrl: null,
        glbSize: null,
        posterUrl: null,
        order: 0,
        published: true,
      },
      {
        _id: '2',
        title: 'Tactile Synth Console',
        slug: 'tactile-synth-console',
        description: 'Prop study',
        category: 'Props',
        tags: ['prop'],
        glbUrl: null,
        glbSize: null,
        posterUrl: null,
        order: 1,
        published: true,
      },
      {
        _id: '3',
        title: 'Swiss Grid Atrium',
        slug: 'swiss-grid-atrium',
        description: 'Environment study',
        category: 'Environments',
        tags: ['arch'],
        glbUrl: null,
        glbSize: null,
        posterUrl: null,
        order: 2,
        published: true,
      },
    ],
  }),
}));

function LocationEcho() {
  const loc = useLocation();
  return <span data-testid="location-search">{loc.search}</span>;
}

function renderThreeD(initialEntry = '/3d') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <ThreeDPage />
        <LocationEcho />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('ThreeDPage (/3d)', () => {
  it('syncs ?tab= query param on initial load and tab click', () => {
    renderThreeD('/3d?tab=props');

    const propsTab = screen.getByRole('tab', { name: /props/i });
    expect(propsTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Tactile Synth Console')).toBeInTheDocument();
    expect(screen.queryByText('Monolith Automaton')).not.toBeInTheDocument();

    const allTab = screen.getByRole('tab', { name: /all/i });
    fireEvent.click(allTab);
    expect(allTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('location-search')).toHaveTextContent('');
    expect(screen.getByText('Monolith Automaton')).toBeInTheDocument();
  });

  it('supports keyboard ArrowRight navigation and opens/closes modal with Escape', () => {
    renderThreeD('/3d');

    const tablist = screen.getByRole('tablist');
    fireEvent.keyDown(tablist, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: /characters/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByTestId('location-search')).toHaveTextContent('?tab=characters');

    fireEvent.click(screen.getByRole('button', { name: /inspect monolith automaton in 3d/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
