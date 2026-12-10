import { createEvent, type EventAttributes } from 'ics';

export interface BookingIcsInput {
  start: Date | string;
  end: Date | string;
  topic: string;
  status: string;
  meetingUrl?: string;
  adminNote?: string;
  name: string;
  email: string;
}

/**
 * Generates an RFC 5545 .ics calendar invite string for a booking.
 */
export function buildBookingIcs(booking: BookingIcsInput): string | undefined {
  const start = new Date(booking.start);
  const end = new Date(booking.end);
  const durationMinutes = Math.max(15, Math.round((end.getTime() - start.getTime()) / 60_000));

  const event: EventAttributes = {
    start: [
      start.getUTCFullYear(),
      start.getUTCMonth() + 1,
      start.getUTCDate(),
      start.getUTCHours(),
      start.getUTCMinutes(),
    ],
    startInputType: 'utc',
    startOutputType: 'utc',
    duration: { minutes: durationMinutes },
    title: `Meeting with M. Dwi Cahya Winantio — ${booking.topic}`,
    description: [
      `Topic: ${booking.topic}`,
      `Status: ${booking.status}`,
      booking.meetingUrl ? `Meeting Link: ${booking.meetingUrl}` : null,
      booking.adminNote ? `Note: ${booking.adminNote}` : null,
    ]
      .filter(Boolean)
      .join('\n'),
    location: booking.meetingUrl || 'Online (link will be shared upon approval)',
    status: booking.status === 'approved' ? 'CONFIRMED' : 'TENTATIVE',
    organizer: { name: 'M. Dwi Cahya Winantio', email: 'hello@dwiscript.my.id' },
    attendees: [{ name: booking.name, email: booking.email, rsvp: true }],
  };

  const { error, value } = createEvent(event);
  if (error) {
    throw error;
  }
  return value ?? undefined;
}
