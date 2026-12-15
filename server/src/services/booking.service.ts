import { DateTime } from 'luxon';
import { Availability, Booking, DEFAULT_WEEKLY_RULES } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import { sendBookingRequestedEmail, sendBookingStatusEmail } from './mail.service.js';

const LEAD_TIME_MINUTES = 60;

export async function getAvailabilityConfig() {
  let config = await Availability.findOne({ singletonKey: 'default' }).lean();
  if (!config) {
    const created = await Availability.create({
      singletonKey: 'default',
      timezone: 'Asia/Makassar',
      slotDurationMin: 30,
      bufferMin: 0,
      maxDaysAhead: 30,
      weeklyRules: DEFAULT_WEEKLY_RULES,
      blockedDates: [],
    });
    config = created.toObject();
  }
  return config;
}

export async function upsertAvailabilityConfig(payload: Record<string, unknown>) {
  return Availability.findOneAndUpdate(
    { singletonKey: 'default' },
    { ...payload, singletonKey: 'default' },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).lean();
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

  const dayOfWeek = requestedDay.weekday % 7; // 0 = Sun, 1 = Mon .. 6 = Sat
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

  const dayRangeStartUtc = requestedDay.toUTC().toJSDate();
  const dayRangeEndUtc = requestedDay.plus({ days: 1 }).toUTC().toJSDate();

  const existingBookings = await Booking.find({
    start: { $gte: dayRangeStartUtc, $lt: dayRangeEndUtc },
    status: { $in: ['pending', 'approved'] },
  })
    .select('start')
    .lean();

  const bookedTimestamps = new Set(existingBookings.map((b) => new Date(b.start).getTime()));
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
  if (!payload.start) {
    const inquiry = await Booking.create({
      start: null,
      end: null,
      visitorTimezone: payload.visitorTimezone,
      name: payload.name,
      email: payload.email,
      topic: payload.topic,
      status: 'pending',
    });
    return inquiry.toObject();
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
    (s) => new Date(s.start).getTime() === startDt.toMillis() && s.available
  );

  if (!matchingSlot) {
    throw new AppError('This time slot is no longer available', {
      statusCode: 409,
      code: 'SLOT_UNAVAILABLE',
    });
  }

  const booking = await Booking.create({
    start: new Date(matchingSlot.start),
    end: new Date(matchingSlot.end),
    visitorTimezone: payload.visitorTimezone,
    name: payload.name,
    email: payload.email,
    topic: payload.topic,
    status: 'pending',
  });

  const created = booking.toObject();
  await sendBookingRequestedEmail(created);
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
  const { page, limit, skip } = parsePagination(query);
  const filter: Record<string, any> = {};

  if (typeof query.status === 'string' && query.status && query.status !== 'all') {
    filter.status = query.status;
  }
  if (typeof query.from === 'string' || typeof query.to === 'string') {
    const range: Record<string, Date> = {};
    if (typeof query.from === 'string' && query.from) {
      const fromDate = new Date(query.from);
      if (!Number.isNaN(fromDate.getTime())) range.$gte = fromDate;
    }
    if (typeof query.to === 'string' && query.to) {
      const toDate = new Date(query.to);
      if (!Number.isNaN(toDate.getTime())) range.$lte = toDate;
    }
    if (Object.keys(range).length > 0) filter.start = range;
  }

  const [items, total] = await Promise.all([
    Booking.find(filter).sort({ start: 1 }).skip(skip).limit(limit).lean(),
    Booking.countDocuments(filter),
  ]);

  return { data: items, meta: buildPaginationMeta({ page, limit, total }) };
}

export async function updateBooking(
  id: string,
  payload: { status?: string; meetingUrl?: string; adminNote?: string }
) {
  const existing = await Booking.findById(id).lean();
  if (!existing) {
    throw new AppError('Booking not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const updated = await Booking.findByIdAndUpdate(id, payload, {
    returnDocument: 'after',
    runValidators: true,
  }).lean();

  if (
    updated &&
    payload.status &&
    payload.status !== existing.status &&
    ['approved', 'declined'].includes(payload.status)
  ) {
    await sendBookingStatusEmail(updated as any);
  }

  return updated;
}

export async function deleteBooking(id: string) {
  const deleted = await Booking.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError('Booking not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return { deleted: true };
}
