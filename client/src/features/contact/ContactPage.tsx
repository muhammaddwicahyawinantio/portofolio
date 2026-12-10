import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import clsx from 'clsx';
import { Button } from '../../components/ui/Button.jsx';
import { FALLBACK_PROFILE, useLandingProfile } from '../landing/api.js';
import {
  TIMEZONE_OPTIONS,
  buildMonthGrid,
  formatTimeInZone,
  getTodayWitaDateStr,
  getVisitorTimezone,
  useAvailability,
  useCreateBooking,
  useSubmitContact,
} from './api.js';

const WEEKDAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

const bookingFormSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Please enter a valid email'),
  topic: z.string().trim().min(3, 'Please share a brief topic'),
});

const contactFormSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Please enter a valid email'),
  subject: z.string().trim().min(2, 'Subject is required'),
  body: z.string().trim().min(10, 'Message must be at least 10 characters'),
});

function formatMonthLabel(year: number, monthIndex: number) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, monthIndex, 1)));
}

interface SlotOption {
  start: string;
  end: string;
  labelWita: string;
  available: boolean;
}

interface BookingSuccessState {
  slotWita: string;
  slotLocal: string;
  tz: string;
  booking: unknown;
}

export function ContactPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'message' ? 'message' : 'booking';
  const [activeTab, setActiveTab] = useState(initialTab);

  const todayWita = useMemo(() => getTodayWitaDateStr(), []);
  const [selectedDate, setSelectedDate] = useState(todayWita);
  const [viewYear, setViewYear] = useState(() => Number(todayWita.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(todayWita.slice(5, 7)) - 1);
  const [selectedSlot, setSelectedSlot] = useState<SlotOption | null>(null);
  const [visitorTz, setVisitorTz] = useState(() => getVisitorTimezone());

  const [bookingSuccess, setBookingSuccess] = useState<BookingSuccessState | null>(null);
  const [bookingConflict, setBookingConflict] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [messageSuccess, setMessageSuccess] = useState(false);
  const [messageError, setMessageError] = useState('');

  const profileQuery = useLandingProfile();
  const profile = profileQuery.data || FALLBACK_PROFILE;

  const availabilityQuery = useAvailability(selectedDate);
  const bookingMutation = useCreateBooking();
  const contactMutation = useSubmitContact();

  const bookingForm = useForm({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: { name: '', email: '', topic: '' },
  });

  const contactForm = useForm({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { name: '', email: '', subject: '', body: '' },
  });

  const monthCells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const slots = availabilityQuery.data?.slots || [];

  const tzOptions = useMemo(() => {
    const exists = TIMEZONE_OPTIONS.some((o) => o.value === visitorTz);
    return exists
      ? TIMEZONE_OPTIONS
      : [{ value: visitorTz, label: `Local (${visitorTz})` }, ...TIMEZONE_OPTIONS];
  }, [visitorTz]);

  function switchTab(next: string) {
    setActiveTab(next);
    setSearchParams({ tab: next }, { replace: true });
  }

  function shiftMonth(delta: number) {
    const dt = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    setViewYear(dt.getUTCFullYear());
    setViewMonth(dt.getUTCMonth());
  }

  async function onBookingSubmit(values: z.infer<typeof bookingFormSchema>) {
    if (!selectedSlot) {
      setBookingError('Please select an available 30-minute time slot.');
      return;
    }
    setBookingError('');
    setBookingConflict(false);
    try {
      const res = await bookingMutation.mutateAsync({
        start: selectedSlot.start,
        visitorTimezone: visitorTz,
        ...values,
      });
      setBookingSuccess({
        slotWita: `${selectedDate} · ${selectedSlot.labelWita} WITA`,
        slotLocal: formatTimeInZone(selectedSlot.start, visitorTz),
        tz: visitorTz,
        booking: res.data,
      });
      setSelectedSlot(null);
      bookingForm.reset();
      availabilityQuery.refetch();
    } catch (err: any) {
      if (err?.status === 409 || err?.code === 'SLOT_UNAVAILABLE') {
        setBookingConflict(true);
        setSelectedSlot(null);
        availabilityQuery.refetch();
      } else {
        setBookingError(err?.message || 'Could not complete booking.');
      }
    }
  }

  async function onContactSubmit(values: z.infer<typeof contactFormSchema>) {
    setMessageError('');
    setMessageSuccess(false);
    try {
      await contactMutation.mutateAsync(values);
      setMessageSuccess(true);
      contactForm.reset();
    } catch (err: any) {
      setMessageError(err?.message || 'Could not send message.');
    }
  }

  const witaClock = formatTimeInZone(new Date().toISOString(), 'Asia/Makassar');

  return (
    <div className="bg-bg text-ink px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left Column */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-sm">
            <span className="type-mono-sm uppercase text-gray-700">01 / CONTACT &amp; BOOKING</span>
            <h1 className="type-display-ai text-ink">Let&apos;s talk.</h1>
            <p className="text-lg text-gray-700 max-w-md">
              Send a direct message or book a 30-minute call for full-stack architecture, web apps,
              or technical collaboration.
            </p>
          </div>

          <div>
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface border border-line type-mono-sm uppercase text-ink">
              <span className="w-2 h-2 rounded-full bg-ink" aria-hidden="true" />
              <span>
                WITA {witaClock} · {(profile.location || 'BANJARMASIN, ID').toUpperCase()}
              </span>
            </span>
          </div>

          <div className="flex flex-col gap-gutter-md pt-gutter-sm border-t border-line">
            <div className="flex flex-col gap-1">
              <span className="type-mono-sm uppercase text-gray-700">DIRECT EMAIL</span>
              <a
                href={`mailto:${profile.email || 'hello@dwiscript.my.id'}`}
                className="type-headline-md text-ink hover:bg-ink hover:text-bg px-2 py-1 -ml-2 rounded-sm w-fit transition-colors duration-150"
              >
                {profile.email || 'hello@dwiscript.my.id'} ↗
              </a>
            </div>

            {(profile.socials?.length ?? 0) > 0 && (
              <div className="flex flex-col gap-2">
                <span className="type-mono-sm uppercase text-gray-700">SOCIAL</span>
                <div className="flex flex-wrap items-center gap-2">
                  {(profile.socials || []).map((soc: any) => (
                    <a
                      key={soc.label}
                      href={soc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-surface text-ink border border-line hover:bg-ink hover:text-bg hover:border-ink transition-colors type-mono-sm uppercase"
                    >
                      <span>{soc.label}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {bookingSuccess && (
            <aside
              role="status"
              aria-label="Booking confirmation"
              className="bg-surface border border-ink rounded p-gutter-md flex flex-col gap-2"
            >
              <div className="flex items-center justify-between">
                <span className="type-mono-sm uppercase text-gray-700">BOOKING RECEIVED</span>
                <span className="type-mono-sm uppercase text-ink">✓ PENDING</span>
              </div>
              <p className="font-display text-lg font-semibold text-ink">
                Booked — check your email for the .ics calendar invite.
              </p>
              <span className="type-mono-sm uppercase text-gray-700">
                {bookingSuccess.slotWita} · YOUR TIME: {bookingSuccess.slotLocal} ({bookingSuccess.tz})
              </span>
            </aside>
          )}
        </div>

        {/* Right Column: Tabs + Booking / Message Card */}
        <div className="lg:col-span-7">
          <section
            id="booking-card"
            aria-label="Contact and scheduling"
            className="bg-surface border border-line rounded p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-lg"
          >
            <div
              role="tablist"
              aria-label="Contact mode"
              className="flex items-center gap-2 border-b border-line pb-gutter-sm"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'message'}
                onClick={() => switchTab('message')}
                className={clsx(
                  'px-5 py-2 rounded-full border text-sm font-medium transition-colors duration-150',
                  activeTab === 'message'
                    ? 'bg-ink text-bg border-ink'
                    : 'bg-surface text-ink border-line hover:bg-ink hover:text-bg'
                )}
              >
                Send message
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'booking'}
                onClick={() => switchTab('booking')}
                className={clsx(
                  'px-5 py-2 rounded-full border text-sm font-medium transition-colors duration-150',
                  activeTab === 'booking'
                    ? 'bg-ink text-bg border-ink'
                    : 'bg-surface text-ink border-line hover:bg-ink hover:text-bg'
                )}
              >
                Book a meeting
              </button>
            </div>

            {activeTab === 'booking' ? (
              <div role="tabpanel" className="flex flex-col gap-gutter-lg">
                {/* Month Calendar */}
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between">
                    <span className="type-headline-md text-ink">
                      {formatMonthLabel(viewYear, viewMonth)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Previous month"
                        onClick={() => shiftMonth(-1)}
                        className="w-8 h-8 rounded-full border border-line flex items-center justify-center type-mono-sm text-ink hover:bg-ink hover:text-bg"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        aria-label="Next month"
                        onClick={() => shiftMonth(1)}
                        className="w-8 h-8 rounded-full border border-line flex items-center justify-center type-mono-sm text-ink hover:bg-ink hover:text-bg"
                      >
                        →
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center py-2 border-y border-line">
                    {WEEKDAYS.map((wd) => (
                      <span key={wd} className="type-mono-sm uppercase text-gray-700">
                        {wd}
                      </span>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-2 text-center type-mono-sm">
                    {monthCells.map((cell, idx) => {
                      if (!cell) return <span key={`e-${idx}`} />;
                      const isPast = cell.dateStr < todayWita;
                      const isSelected = cell.dateStr === selectedDate;
                      return (
                        <button
                          key={cell.dateStr}
                          type="button"
                          disabled={isPast}
                          aria-pressed={isSelected}
                          onClick={() => {
                            setSelectedDate(cell.dateStr);
                            setSelectedSlot(null);
                            setBookingConflict(false);
                          }}
                          className={clsx(
                            'h-9 w-9 mx-auto rounded-full flex items-center justify-center transition-colors duration-150',
                            isPast && 'bg-bg text-gray-500 line-through cursor-not-allowed',
                            !isPast && isSelected && 'bg-ink text-bg',
                            !isPast && !isSelected && 'text-ink hover:bg-bg'
                          )}
                        >
                          {String(cell.day).padStart(2, '0')}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 30-Min Slots */}
                <div className="flex flex-col gap-2 pt-gutter-sm border-t border-line">
                  <span className="type-mono-sm uppercase text-gray-700">
                    30-MINUTE SLOTS · {selectedDate} (WITA)
                  </span>

                  {availabilityQuery.isLoading ? (
                    <span className="type-mono-sm text-gray-500">LOADING SLOTS...</span>
                  ) : slots.length === 0 ? (
                    <span className="type-mono-sm text-gray-500">
                      NO AVAILABLE SLOTS ON THIS DATE — TRY ANOTHER WEEKDAY
                    </span>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {slots.map((slot: SlotOption) => {
                        const isPicked = selectedSlot?.start === slot.start;
                        const localLabel = formatTimeInZone(slot.start, visitorTz);
                        return (
                          <button
                            key={slot.start}
                            type="button"
                            disabled={!slot.available}
                            aria-pressed={isPicked}
                            onClick={() => {
                              setSelectedSlot(slot);
                              setBookingError('');
                            }}
                            className={clsx(
                              'py-2 px-3 rounded-full border type-mono-sm transition-colors duration-150 flex flex-col items-center',
                              !slot.available &&
                                'bg-bg text-gray-500 border-line line-through cursor-not-allowed',
                              slot.available &&
                                isPicked &&
                                'bg-ink text-bg border-ink',
                              slot.available &&
                                !isPicked &&
                                'bg-surface text-ink border-line hover:border-ink'
                            )}
                          >
                            <span>{slot.labelWita} WITA</span>
                            {visitorTz !== 'Asia/Makassar' && localLabel && (
                              <span className="text-[10px] opacity-75">{localLabel} local</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Timezone Selector */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="visitor-tz" className="type-mono-sm uppercase text-gray-700">
                    YOUR TIMEZONE
                  </label>
                  <select
                    id="visitor-tz"
                    value={visitorTz}
                    onChange={(e) => setVisitorTz(e.target.value)}
                    className="w-full bg-bg border border-line rounded px-3.5 py-2.5 type-mono-sm text-ink focus:border-ink"
                  >
                    {tzOptions.map((tz) => (
                      <option key={tz.value} value={tz.value}>
                        WITA (UTC+8) — your time: {tz.label}
                      </option>
                    ))}
                  </select>
                </div>

                {bookingConflict && (
                  <div
                    role="alert"
                    className="border border-ink bg-bg rounded p-4 flex items-center justify-between gap-3"
                  >
                    <span className="text-sm text-ink">
                      That slot was just taken. Please pick another available time.
                    </span>
                    <Button
                      variant="subtle"
                      size="sm"
                      onClick={() => {
                        setBookingConflict(false);
                        availabilityQuery.refetch();
                      }}
                    >
                      Refresh
                    </Button>
                  </div>
                )}

                {bookingError && (
                  <div role="alert" className="border border-ink bg-bg rounded px-3.5 py-2.5 text-sm text-ink">
                    {bookingError}
                  </div>
                )}

                <form
                  onSubmit={bookingForm.handleSubmit(onBookingSubmit)}
                  noValidate
                  className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-line"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="bk-name" className="type-mono-sm uppercase text-gray-700">
                        NAME
                      </label>
                      <input
                        id="bk-name"
                        {...bookingForm.register('name')}
                        placeholder="Your name"
                        className="w-full bg-bg border border-line rounded px-3.5 py-2.5 text-base text-ink focus:border-ink"
                      />
                      {bookingForm.formState.errors.name && (
                        <span className="text-xs text-ink">
                          {bookingForm.formState.errors.name.message}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="bk-email" className="type-mono-sm uppercase text-gray-700">
                        EMAIL
                      </label>
                      <input
                        id="bk-email"
                        type="email"
                        {...bookingForm.register('email')}
                        placeholder="you@company.com"
                        className="w-full bg-bg border border-line rounded px-3.5 py-2.5 text-base text-ink focus:border-ink"
                      />
                      {bookingForm.formState.errors.email && (
                        <span className="text-xs text-ink">
                          {bookingForm.formState.errors.email.message}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label htmlFor="bk-topic" className="type-mono-sm uppercase text-gray-700">
                      TOPIC
                    </label>
                    <input
                      id="bk-topic"
                      {...bookingForm.register('topic')}
                      placeholder="Project discussion, architecture review, or hiring"
                      className="w-full bg-bg border border-line rounded px-3.5 py-2.5 text-base text-ink focus:border-ink"
                    />
                    {bookingForm.formState.errors.topic && (
                      <span className="text-xs text-ink">
                        {bookingForm.formState.errors.topic.message}
                      </span>
                    )}
                  </div>

                  <div className="pt-2">
                    <Button type="submit" size="lg" disabled={bookingMutation.isPending}>
                      <span>{bookingMutation.isPending ? 'Confirming...' : 'Confirm booking'}</span>
                      <span aria-hidden="true" className="type-mono-sm">
                        ↗
                      </span>
                    </Button>
                  </div>
                </form>
              </div>
            ) : (
              <div role="tabpanel" className="flex flex-col gap-gutter-md">
                {messageSuccess && (
                  <div role="status" className="border border-ink bg-bg rounded p-4 text-sm text-ink">
                    Message sent — thank you! Dwi will get back to you soon.
                  </div>
                )}
                {messageError && (
                  <div role="alert" className="border border-ink bg-bg rounded p-4 text-sm text-ink">
                    {messageError}
                  </div>
                )}

                <form
                  onSubmit={contactForm.handleSubmit(onContactSubmit)}
                  noValidate
                  className="flex flex-col gap-gutter-sm"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="msg-name" className="type-mono-sm uppercase text-gray-700">
                        NAME
                      </label>
                      <input
                        id="msg-name"
                        {...contactForm.register('name')}
                        placeholder="Your name"
                        className="w-full bg-bg border border-line rounded px-3.5 py-2.5 text-base text-ink focus:border-ink"
                      />
                      {contactForm.formState.errors.name && (
                        <span className="text-xs text-ink">
                          {contactForm.formState.errors.name.message}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="msg-email" className="type-mono-sm uppercase text-gray-700">
                        EMAIL
                      </label>
                      <input
                        id="msg-email"
                        type="email"
                        {...contactForm.register('email')}
                        placeholder="you@company.com"
                        className="w-full bg-bg border border-line rounded px-3.5 py-2.5 text-base text-ink focus:border-ink"
                      />
                      {contactForm.formState.errors.email && (
                        <span className="text-xs text-ink">
                          {contactForm.formState.errors.email.message}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label htmlFor="msg-subject" className="type-mono-sm uppercase text-gray-700">
                      SUBJECT
                    </label>
                    <input
                      id="msg-subject"
                      {...contactForm.register('subject')}
                      placeholder="Project inquiry or collaboration"
                      className="w-full bg-bg border border-line rounded px-3.5 py-2.5 text-base text-ink focus:border-ink"
                    />
                    {contactForm.formState.errors.subject && (
                      <span className="text-xs text-ink">
                        {contactForm.formState.errors.subject.message}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <label htmlFor="msg-body" className="type-mono-sm uppercase text-gray-700">
                      MESSAGE
                    </label>
                    <textarea
                      id="msg-body"
                      rows={5}
                      {...contactForm.register('body')}
                      placeholder="Share your timeline, scope, and technical goals..."
                      className="w-full bg-bg border border-line rounded px-3.5 py-2.5 text-base text-ink focus:border-ink"
                    />
                    {contactForm.formState.errors.body && (
                      <span className="text-xs text-ink">
                        {contactForm.formState.errors.body.message}
                      </span>
                    )}
                  </div>

                  <div className="pt-2">
                    <Button type="submit" size="lg" disabled={contactMutation.isPending}>
                      <span>{contactMutation.isPending ? 'Sending...' : 'Send message'}</span>
                      <span aria-hidden="true" className="type-mono-sm">
                        ↗
                      </span>
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
