import type { ReactElement } from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LandingPage } from './LandingPage.jsx';
import { LatestWorks } from './sections/LatestWorks/index.jsx';

function wrap(ui: ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('LandingPage Awwwards Choreography', () => {
  it('renders the exact section order: MacBook -> Hero (HelixRibbonHero) -> Latest Works -> About -> Creative', async () => {
    const { container } = wrap(<LandingPage />);

    const sections = Array.from(container.querySelectorAll('section')).map((el) =>
      el.getAttribute('aria-label')
    );

    expect(sections).toEqual([
      'MacBook Workspace Intro',
      "Hey, I'M M. DWI CAHYA WINANTIO",
      'Latest Works Showcase',
      'The Process',
      'Creative Experiments',
    ]);

    expect(await screen.findByRole('heading', { name: /M\. DWI CAHYA WINANTIO/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /VIEW ALL/i })).toHaveAttribute('href', '/works');
    expect(screen.getByRole('heading', { name: /LATEST WORKS/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /The Process/i })).toBeInTheDocument();
    expect(screen.getByText('[ RESEARCH ]')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /^CREATIVE PLAYGROUND$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tampilkan Sniper Scope/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tampilkan Studio Run/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tampilkan The Brave Knight/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Pixel Runner/i })).not.toBeInTheDocument();
  });

  it('syncs LatestWorks strictly with live projects (renders image + title only, empty when deleted)', () => {
    const { rerender } = wrap(
      <LatestWorks
        projects={[
          {
            _id: 'p1',
            title: 'Alpha Engine',
            slug: 'alpha-engine',
            category: 'web-app',
            year: 2026,
            cover: { _id: 'm1', url: '/uploads/alpha.webp', alt: 'Alpha' },
          },
          {
            _id: 'p2',
            title: 'No Cover Project',
            slug: 'no-cover',
            category: 'web-app',
            year: 2026,
            cover: null,
          },
        ]}
      />
    );

    const alphaLink = screen.getByRole('link', { name: 'Alpha Engine' });
    expect(alphaLink).toHaveAttribute('href', '/works/alpha-engine');
    expect(screen.queryByText('No Cover Project')).not.toBeInTheDocument();

    // When all projects are deleted in Admin, no fake fallback images remain
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <LatestWorks projects={[]} />
        </MemoryRouter>
      </QueryClientProvider>
    );
    expect(screen.getByText(/NO PUBLISHED PROJECTS YET/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Alpha Engine' })).not.toBeInTheDocument();
  });
});
