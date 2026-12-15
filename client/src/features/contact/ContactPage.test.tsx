import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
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

    const bookingSection = screen.getByRole('region', { name: /book a meeting/i });
    expect(bookingSection).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /send a message/i })).not.toBeInTheDocument();

    const slotBtn = await within(bookingSection).findByRole('button', { name: /10:00 WITA/i });
    fireEvent.click(slotBtn);

    fireEvent.change(within(bookingSection).getByLabelText(/^name$/i), {
      target: { value: 'Raka Pratama' },
    });
    fireEvent.change(within(bookingSection).getByLabelText(/^email$/i), {
      target: { value: 'raka@company.co' },
    });
    fireEvent.change(within(bookingSection).getByLabelText(/^topic$/i), {
      target: { value: 'Web architecture' },
    });
    fireEvent.click(within(bookingSection).getByRole('button', { name: /confirm booking/i }));

    expect(
      await screen.findByText(/check your email for the \.ics calendar invite/i)
    ).toBeInTheDocument();
  });

  it('submits an inquiry without selecting a time slot (optional booking)', async () => {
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
            slots: [],
          },
        };
      }
      if (path === '/bookings' && opts?.method === 'POST') {
        return { data: { _id: 'inq1', status: 'pending' } };
      }
      return { data: null };
    });

    renderContact('/contact?tab=booking');

    const bookingSection = screen.getByRole('region', { name: /book a meeting/i });
    fireEvent.change(within(bookingSection).getByLabelText(/^name$/i), {
      target: { value: 'Budi Santoso' },
    });
    fireEvent.change(within(bookingSection).getByLabelText(/^email$/i), {
      target: { value: 'budi@example.com' },
    });
    fireEvent.change(within(bookingSection).getByLabelText(/^topic$/i), {
      target: { value: 'Landing page inquiry' },
    });
    fireEvent.click(within(bookingSection).getByRole('button', { name: /send inquiry/i }));

    expect(
      await screen.findByText(/inquiry received — dwi will reply to your email soon/i)
    ).toBeInTheDocument();

    const bookingCall = mockedApiRequest.mock.calls.find(
      ([path, opts]) => path === '/bookings' && (opts as { method?: string })?.method === 'POST'
    );
    expect(bookingCall).toBeTruthy();
    expect((bookingCall?.[1] as { body: { start: unknown } }).body.start).toBeNull();
  });
});
