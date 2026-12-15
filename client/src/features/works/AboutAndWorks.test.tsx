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
            cvUrl: '/cv-dwi.pdf',
            cvFileName: 'cv-dwi.pdf',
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
    expect(screen.getByRole('link', { name: /(Open|Lihat) CV/i })).toHaveAttribute(
      'href',
      '/cv-dwi.pdf'
    );
    expect(await screen.findByText(/Detailed enterprise architecture work\./i)).toBeInTheDocument();
    expect(await screen.findByText(/S1 Teknik Informatika — UNISKA/i)).toBeInTheDocument();
    expect(
      screen.getByText(/I continuously explore and adapt to the ever-evolving technology landscape/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Hover or click any tile to inspect/i)).not.toBeInTheDocument();

    // ToolMesh hover / click shows tool text tooltip
    const tileBtn = await screen.findByRole('button', { name: /Frontend: React/i });
    fireEvent.click(tileBtn);
    expect(screen.getByRole('status')).toHaveTextContent(/React/i);
  });
});

describe('WorksPage & ProjectDetailPage', () => {
  it('renders works infinite slider from /api/works', async () => {
    mockedApiRequest.mockResolvedValue({
      data: [
        {
          _id: 'w1',
          title: 'Realtime Ledger',
          slug: 'realtime-ledger',
          shortDescription: 'Fast ledger engine',
          description: 'Fast ledger engine description',
          category: 'Dashboard',
          year: '2026',
          image: { url: 'https://example.com/ledger.webp', alt: 'Ledger' },
          tone: '#cfcfcf',
          stack: ['React', 'Node.js'],
          liveUrl: '',
          repoUrl: '',
          featured: true,
          published: true,
          order: 0,
        },
      ],
    });

    renderRoute(<WorksPage />, '/works');
    expect(await screen.findByText('Project 1 of 1: Realtime Ledger')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Selected works' })).toBeInTheDocument();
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
