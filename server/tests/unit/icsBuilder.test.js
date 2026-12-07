import { describe, it, expect } from 'vitest';
import { buildBookingIcs } from '../../src/utils/icsBuilder.js';

describe('buildBookingIcs', () => {
  it('generates a valid RFC 5545 VCALENDAR invite with meeting URL', () => {
    const ics = buildBookingIcs({
      start: '2026-12-10T02:00:00.000Z',
      end: '2026-12-10T02:30:00.000Z',
      name: 'Raka Pratama',
      email: 'raka@company.co',
      topic: 'Full-stack architecture review',
      status: 'approved',
      meetingUrl: 'https://meet.google.com/abc-defg-hij',
    });

    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('Full-stack architecture review');
    expect(ics).toContain('https://meet.google.com/abc-defg-hij');
    expect(ics).toContain('END:VCALENDAR');
  });
});
