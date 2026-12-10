import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ContactPage } from './ContactPage.jsx';
import * as apiModule from '../../lib/api.js';

vi.mock('../../lib/api.js', () => ({
  apiRequest: vi.fn(),
}));

const mockedApiRequest = apiModule.apiRequest as unknown as Mock;

function renderContact(route = '/contact?tab=booking') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <ContactPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('ContactPage', () => {
  it('renders booking slots and submits a booking', async () => {
    mockedApiRequest.mockImplementation(async (path: string, opts?: { method?: string }) => {
      if (path === '/profile') {
        return { data: { location: 'Banjarmasin, ID', email: 'hello@dwiscript.my.id', socials: [] } };
      }
      if (path.startsWith('/availability')) {
        return {
          data: {
            date: '2026-12-10',
            timezone: 'Asia/Makassar',
            slotDurationMin: 30,
            slots: [
              {
                start: '2026-12-10T02:00:00.000Z',
                end: '2026-12-10T02:30:00.000Z',
                labelWita: '10:00',
                available: true,
              },
            ],
          },
        };
      }
      if (path === '/bookings' && opts?.method === 'POST') {
        return { data: { _id: 'bk1', status: 'pending' } };
      }
      return { data: null };
    });

    renderContact('/contact?tab=booking');

    const slotBtn = await screen.findByRole('button', { name: /10:00 WITA/i });
    fireEvent.click(slotBtn);

    fireEvent.change(screen.getByLabelText(/^name$/i), { target: { value: 'Raka Pratama' } });
    fireEvent.change(screen.getByLabelText(/^email$/i), { target: { value: 'raka@company.co' } });
    fireEvent.change(screen.getByLabelText(/^topic$/i), { target: { value: 'Web architecture' } });
    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText(/check your email for the \.ics calendar invite/i)).toBeInTheDocument();
  });

  it('switches to Send message tab and submits contact form', async () => {
    mockedApiRequest.mockImplementation(async (path: string, opts?: { method?: string }) => {
      if (path === '/contact' && opts?.method === 'POST') {
        return { data: { _id: 'm1', status: 'new' } };
      }
      return { data: { slots: [] } };
    });

    renderContact('/contact?tab=message');

    fireEvent.change(screen.getByLabelText(/^name$/i), { target: { value: 'Siti Rahma' } });
    fireEvent.change(screen.getByLabelText(/^email$/i), { target: { value: 'siti@example.com' } });
    fireEvent.change(screen.getByLabelText(/^subject$/i), { target: { value: 'Collaboration' } });
    fireEvent.change(screen.getByLabelText(/^message$/i), {
      target: { value: 'Hi Dwi, would love to discuss a full-stack web project.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    expect(await screen.findByText(/message sent/i)).toBeInTheDocument();
  });
});
