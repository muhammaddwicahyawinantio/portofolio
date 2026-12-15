import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { WorksSlider } from './WorksSlider.jsx';
import type { WorkItem } from './types.js';

const MOCK_WORKS: WorkItem[] = [
  {
    _id: 'w1',
    title: 'MOSH MADNESS',
    slug: 'mosh-madness',
    category: 'E-commerce',
    year: '2026',
    shortDescription: 'Streetwear brand storefront',
    description: 'Storefront for a streetwear label.',
    image: { url: 'https://example.com/1.webp', alt: 'MOSH MADNESS preview' },
    tone: '#cfcfcf',
    stack: ['Next.js', 'Tailwind CSS'],
    liveUrl: 'https://example.com',
    repoUrl: '',
    featured: true,
    published: true,
    order: 0,
  },
  {
    _id: 'w2',
    title: 'Luna AI',
    slug: 'luna-ai',
    category: 'AI Chatbot',
    year: '2026',
    shortDescription: 'Conversational assistant',
    description: 'Context-aware chatbot.',
    image: { url: 'https://example.com/2.webp', alt: 'Luna AI preview' },
    tone: '#bdbdbd',
    stack: ['Next.js', 'Laravel'],
    liveUrl: '',
    repoUrl: 'https://github.com/example',
    featured: true,
    published: true,
    order: 1,
  },
];

describe('WorksSlider', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  it('renders loading skeleton and empty state', () => {
    const { rerender } = render(
      <MemoryRouter>
        <WorksSlider works={[]} isLoading />
      </MemoryRouter>
    );
    expect(screen.getByLabelText('Loading works')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <WorksSlider works={[]} isLoading={false} />
      </MemoryRouter>
    );
    expect(screen.getByText('No projects yet')).toBeInTheDocument();
  });

  it('renders works panels, minimap info, aria-live region, and opens/closes detail overlay', () => {
    render(
      <MemoryRouter initialEntries={['/works']}>
        <Routes>
          <Route path="/works" element={<WorksSlider works={MOCK_WORKS} />} />
          <Route
            path="/works/:slug"
            element={<WorksSlider works={MOCK_WORKS} activeSlug="mosh-madness" />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Project 1 of 2: MOSH MADNESS')).toBeInTheDocument();
    expect(screen.getAllByText('Streetwear brand storefront').length).toBeGreaterThan(0);

    const triggers = screen.getAllByRole('button', { name: 'Open details for MOSH MADNESS' });
    const activeTrigger = triggers.find((el) => el.getAttribute('tabindex') === '0');
    expect(activeTrigger).toBeDefined();

    // Click active panel button -> opens detail overlay at /works/mosh-madness
    fireEvent.click(activeTrigger!);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText('Storefront for a streetwear label.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Visit site/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /View source/i })).not.toBeInTheDocument();

    // Escape closes overlay
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
