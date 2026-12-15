import { DateTime } from 'luxon';
import { getSupabaseClient } from '../config/supabase.js';
import { AppError } from '../utils/AppError.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import { sendBookingRequestedEmail, sendBookingStatusEmail } from './mail.service.js';
import { throwIfDbError } from '../repositories/dbErrors.js';
import { mapAvailability, mapBooking, payloadToSnake } from '../repositories/mappers.js';

const LEAD_TIME_MINUTES = 60;

export const DEFAULT_WEEKLY_RULES = [
  { dayOfWeek: 0, enabled: false, startTime: '09:00', endTime: '17:00' },
  { dayOfWeek: 1, enabled: true, startTime: '09:00', endTime: '17:00' },
  { dayOfWeek: 2, enabled: true, startTime: '09:00', endTime: '17:00' },
  { dayOfWeek: 3, enabled: true, startTime: '09:00', endTime: '17:00' },
  { dayOfWeek: 4, enabled: true, startTime: '09:00', endTime: '17:00' },
  { dayOfWeek: 5, enabled: true, startTime: '09:00', endTime: '17:00' },
  { dayOfWeek: 6, enabled: false, startTime: '09:00', endTime: '17:00' },
];

export async function getAvailabilityConfig() {
  const supabase = getSupabaseClient();
  const { data: existing, error } = await supabase
    .from('availability')
    .select('*')
    .eq('singleton_key', 'default')
    .maybeSingle();
  throwIfDbError(error);

  if (existing) {
    return mapAvailability(existing)!;
  }

  const { data: created, error: createErr } = await supabase
    .from('availability')
    .insert({
      singleton_key: 'default',
      timezone: 'Asia/Makassar',
      slot_duration_min: 30,
      buffer_min: 0,
      max_days_ahead: 30,
      weekly_rules: DEFAULT_WEEKLY_RULES,
      blocked_dates: [],
    })
    .select('*')
    .single();
  throwIfDbError(createErr);

  return mapAvailability(created)!;
}

export async function upsertAvailabilityConfig(payload: Record<string, unknown>) {
  const supabase = getSupabaseClient();
  const snake = payloadToSnake({ ...payload, singletonKey: 'default' });
  const { data: updated, error } = await supabase
    .from('availability')
    .upsert(snake, { onConflict: 'singleton_key' })
    .select('*')
    .single();
  throwIfDbError(error);

  return mapAvailability(updated);
}

function parseTimeParts(hhmm: string) {
  const [hour, minute] = hhmm.split(':').map((n: string) => Number.parseInt(n, 10));
  return { hour, minute };
}

export async function getAvailableSlots(dateStr: string) {
  const config = await getAvailabilityConfig();
  const zone = config.timezone || 'Asia/Makassar';

  const requestedDay = DateTime.fromISO(dateStr, { zone }).startOf('day');
  if (!requestedDay.isValid) {
    throw new AppError('Invalid date format', { statusCode: 400, code: 'VALIDATION_ERROR' });
  }

  const nowInZone = DateTime.now().setZone(zone);
  const todayStart = nowInZone.startOf('day');
  const maxDate = todayStart.plus({ days: config.maxDaysAhead });

  if (requestedDay < todayStart || requestedDay > maxDate) {
    return {
      date: dateStr,
      timezone: zone,
      slotDurationMin: config.slotDurationMin,
      slots: [],
    };
  }

  if (config.blockedDates.includes(dateStr)) {
    return {
      date: dateStr,
      timezone: zone,
      slotDurationMin: config.slotDurationMin,
      slots: [],
    };
  }

  const dayOfWeek = requestedDay.weekday % 7;
  const rule = config.weeklyRules.find((r: any) => r.dayOfWeek === dayOfWeek);
  if (!rule || !rule.enabled) {
    return {
      date: dateStr,
      timezone: zone,
      slotDurationMin: config.slotDurationMin,
      slots: [],
    };
  }

  const startParts = parseTimeParts(rule.startTime);
  const endParts = parseTimeParts(rule.endTime);
  const windowStart = requestedDay.set(startParts);
  const windowEnd = requestedDay.set(endParts);

  const dayRangeStartUtc = requestedDay.toUTC().toISO()!;
  const dayRangeEndUtc = requestedDay.plus({ days: 1 }).toUTC().toISO()!;

  const supabase = getSupabaseClient();
  const { data: existingBookings, error } = await supabase
    .from('bookings')
    .select('start')
    .gte('start', dayRangeStartUtc)
    .lt('start', dayRangeEndUtc)
    .in('status', ['pending', 'approved']);
  throwIfDbError(error);

  const bookedTimestamps = new Set(
    (existingBookings || []).filter((b) => b.start).map((b) => new Date(b.start).getTime())
  );
  const minBookableTime = DateTime.now().plus({ minutes: LEAD_TIME_MINUTES });

  const slots = [];
  let cursor = windowStart;
  const stepMinutes = config.slotDurationMin + (config.bufferMin || 0);

  while (cursor.plus({ minutes: config.slotDurationMin }) <= windowEnd) {
    const slotEnd = cursor.plus({ minutes: config.slotDurationMin });
    const startUtc = cursor.toUTC();
    const endUtc = slotEnd.toUTC();

    const isBookable =
      startUtc > minBookableTime && !bookedTimestamps.has(startUtc.toMillis());

    slots.push({
      start: startUtc.toISO(),
      end: endUtc.toISO(),
      labelWita: cursor.toFormat('HH:mm'),
      available: isBookable,
    });

    cursor = cursor.plus({ minutes: stepMinutes });
  }

  return {
    date: dateStr,
    timezone: zone,
    slotDurationMin: config.slotDurationMin,
    slots,
  };
}

export async function createBooking(payload: {
  start?: string | null;
  visitorTimezone: string;
  name: string;
  email: string;
  topic: string;
}) {
  const supabase = getSupabaseClient();

  if (!payload.start) {
    const { data: inquiry, error } = await supabase
      .from('bookings')
      .insert({
        start: null,
        end: null,
        visitor_timezone: payload.visitorTimezone,
        name: payload.name,
        email: payload.email.toLowerCase(),
        topic: payload.topic,
        status: 'pending',
      })
      .select('*')
      .single();
    throwIfDbError(error);
    return mapBooking(inquiry);
  }

  const config = await getAvailabilityConfig();
  const zone = config.timezone || 'Asia/Makassar';

  const startDt = DateTime.fromISO(payload.start, { zone: 'utc' });
  if (!startDt.isValid) {
    throw new AppError('Invalid start datetime', { statusCode: 400, code: 'VALIDATION_ERROR' });
  }

  const dateInWita = startDt.setZone(zone).toFormat('yyyy-MM-dd');
  const availability = await getAvailableSlots(dateInWita);
  const matchingSlot = availability.slots.find(
    (s) => s.start && new Date(s.start).getTime() === startDt.toMillis() && s.available
  );

  if (!matchingSlot || !matchingSlot.start || !matchingSlot.end) {
    throw new AppError('This time slot is no longer available', {
      statusCode: 409,
      code: 'SLOT_UNAVAILABLE',
    });
  }

  const { data: booking, error } = await supabase
    .from('bookings')
    .insert({
      start: new Date(matchingSlot.start).toISOString(),
      end: new Date(matchingSlot.end).toISOString(),
      visitor_timezone: payload.visitorTimezone,
      name: payload.name,
      email: payload.email.toLowerCase(),
      topic: payload.topic,
      status: 'pending',
    })
    .select('*')
    .single();
  throwIfDbError(error);

  const created = mapBooking(booking)!;
  await sendBookingRequestedEmail(created as any);
  return created;
}

interface BookingListQuery {
  page?: string | number;
  limit?: string | number;
  status?: string;
  from?: string;
  to?: string;
}

export async function listBookings(query: BookingListQuery = {}) {
  const supabase = getSupabaseClient();
  const { page, limit, skip } = parsePagination(query);

  let req = supabase.from('bookings').select('*', { count: 'exact' }).order('start', { ascending: true });

  if (typeof query.status === 'string' && query.status && query.status !== 'all') {
    req = req.eq('status', query.status);
  }
  if (typeof query.from === 'string' && query.from) {
    const fromDate = new Date(query.from);
    if (!Number.isNaN(fromDate.getTime())) req = req.gte('start', fromDate.toISOString());
  }
  if (typeof query.to === 'string' && query.to) {
    const toDate = new Date(query.to);
    if (!Number.isNaN(toDate.getTime())) req = req.lte('start', toDate.toISOString());
  }

  const { data: items, error, count } = await req.range(skip, skip + limit - 1);
  throwIfDbError(error);

  return {
    data: (items || []).map(mapBooking),
    meta: buildPaginationMeta({ page, limit, total: count ?? 0 }),
  };
}

export async function updateBooking(
  id: string,
  payload: { status?: string; meetingUrl?: string; adminNote?: string }
) {
  const supabase = getSupabaseClient();
  const { data: existing, error: findErr } = await supabase
    .from('bookings')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  throwIfDbError(findErr);

  if (!existing) {
    throw new AppError('Booking not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const snake = payloadToSnake(payload);
  const { data: updated, error } = await supabase
    .from('bookings')
    .update(snake)
    .eq('id', id)
    .select('*')
    .single();
  throwIfDbError(error);

  const mapped = mapBooking(updated)!;
  if (
    payload.status &&
    payload.status !== existing.status &&
    ['approved', 'declined'].includes(payload.status)
  ) {
    await sendBookingStatusEmail(mapped as any);
  }

  return mapped;
}

export async function deleteBooking(id: string) {
  const supabase = getSupabaseClient();
  const { data: deleted, error } = await supabase
    .from('bookings')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();
  throwIfDbError(error);

  if (!deleted) {
    throw new AppError('Booking not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return { deleted: true };
}
