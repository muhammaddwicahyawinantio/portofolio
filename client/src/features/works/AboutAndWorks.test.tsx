import type { ReactElement } from 'react';
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AboutPage } from '../about/AboutPage.jsx';
import { WorksPage } from './WorksPage.jsx';
import { ProjectDetailPage } from './ProjectDetailPage.jsx';
import * as apiModule from '../../lib/api.js';

vi.mock('../../lib/api.js', () => ({
  apiRequest: vi.fn(),
}));

const mockedApiRequest = apiModule.apiRequest as unknown as Mock;

function renderRoute(ui: ReactElement, initialEntry = '/') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('AboutPage', () => {
  it('renders profile, accordion experience timeline, education, and grouped skills from API', async () => {
    mockedApiRequest.mockImplementation(async (path: string) => {
      if (path === '/profile') {
        return {
          data: {
            fullName: 'M. Dwi Cahya Winantio',
            headline: 'Full Stack Developer',
            location: 'Banjarmasin, ID',
            openForWork: true,
            availabilityLabel: 'Available',
            bioParagraphs: ['Editorial bio paragraph from API.'],
            socials: [],
          },
        };
      }
      if (path === '/experiences') {
        return {
          data: [
            {
              _id: 'e1',
              role: 'IT Staff',
              company: 'PT Solusi Intira Sejahtera',
              periodLabel: '2021 — 2023',
              summary: 'Enterprise systems.',
              description: 'Detailed enterprise architecture work.',
              stack: ['Laravel', 'MySQL'],
            },
          ],
        };
      }
      if (path === '/education') {
        return {
          data: [
            {
              _id: 'ed1',
              institution: 'UNISKA',
              title: 'S1 Teknik Informatika',
              kind: 'degree',
              periodLabel: '2020 — 2024',
              description: 'Computer Science degree.',
            },
          ],
        };
      }
      if (path === '/skills') {
        return {
          data: [{ _id: 's1', name: 'React', group: 'frontend' }],
        };
      }
      return { data: [] };
    });

    renderRoute(<AboutPage />, '/about');

    expect(await screen.findByText('Editorial bio paragraph from API.')).toBeInTheDocument();
    expect(await screen.findByText(/Detailed enterprise architecture work\./i)).toBeInTheDocument();
    expect(await screen.findByText(/S1 Teknik Informatika — UNISKA/i)).toBeInTheDocument();
    expect(await screen.findByText('React')).toBeInTheDocument();
  });
});

describe('WorksPage & ProjectDetailPage', () => {
  it('renders projects and toggles between Grid and List layouts', async () => {
    mockedApiRequest.mockResolvedValue({
      data: [
        {
          _id: 'p1',
          title: 'Realtime Ledger',
          slug: 'realtime-ledger',
          summary: 'Fast ledger engine',
          category: 'web-app',
          year: 2026,
          stack: ['React', 'Node.js'],
        },
      ],
    });

    renderRoute(<WorksPage />, '/works');
    expect(await screen.findByText('Realtime Ledger')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Works \(1\)/i })).toBeInTheDocument();

    const listBtn = screen.getByRole('button', { name: /list/i });
    fireEvent.click(listBtn);
    expect(listBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('renders project detail case study and next project link', async () => {
    mockedApiRequest.mockResolvedValueOnce({
      data: {
        project: {
          _id: 'p1',
          title: 'Realtime Ledger',
          slug: 'realtime-ledger',
          summary: 'Fast ledger engine',
          content: 'Paragraph one of case study.\n\nParagraph two of case study.',
          category: 'web-app',
          year: 2026,
          role: 'Lead Developer',
          stack: ['React', 'MongoDB'],
        },
        nextProject: {
          title: 'Next Work',
          slug: 'next-work',
          year: 2025,
        },
      },
    });

    renderRoute(
      <Routes>
        <Route path="/works/:slug" element={<ProjectDetailPage />} />
      </Routes>,
      '/works/realtime-ledger'
    );

    expect(await screen.findByRole('heading', { name: 'Realtime Ledger' })).toBeInTheDocument();
    expect(screen.getByText('Paragraph one of case study.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Next Work/i })).toHaveAttribute(
      'href',
      '/works/next-work'
    );
  });
});
