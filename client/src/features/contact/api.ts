import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../lib/api.js';

export const TIMEZONE_OPTIONS = [
  { value: 'Asia/Makassar', label: 'WITA (UTC+8 · Banjarmasin)' },
  { value: 'Asia/Singapore', label: 'SGT (UTC+8 · Singapore)' },
  { value: 'Asia/Jakarta', label: 'WIB (UTC+7 · Jakarta)' },
  { value: 'Europe/Berlin', label: 'CET (UTC+1 · Europe)' },
  { value: 'America/Los_Angeles', label: 'PST (UTC-8 · US West)' },
  { value: 'UTC', label: 'UTC (UTC+0)' },
];

export function getVisitorTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Makassar';
  } catch {
    return 'Asia/Makassar';
  }
}

export function getTodayWitaDateStr() {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Makassar',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    return `${y}-${m}-${d}`;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function formatTimeInZone(isoString: string, timeZone: string) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

export function buildMonthGrid(year: number, monthIndex: number) {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  // Monday-first offset (0 = Mon .. 6 = Sun)
  const startOffset = (firstDay.getUTCDay() + 6) % 7;

  const cells: Array<{ day: number; dateStr: string } | null> = [];
  for (let i = 0; i < startOffset; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const mm = String(monthIndex + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    cells.push({
      day: d,
      dateStr: `${year}-${mm}-${dd}`,
    });
  }
  return cells;
}

export function useAvailability(dateStr: string) {
  return useQuery({
    queryKey: ['public', 'availability', dateStr],
    queryFn: async () => (await apiRequest(`/availability?date=${encodeURIComponent(dateStr)}`)).data,
    enabled: Boolean(dateStr),
    retry: false,
  });
}

export function useCreateBooking() {
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => apiRequest('/bookings', { method: 'POST', body }),
  });
}

export function useSubmitContact() {
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => apiRequest('/contact', { method: 'POST', body }),
  });
}
