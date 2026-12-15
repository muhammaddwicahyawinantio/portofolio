import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import clsx from 'clsx';
import { Button } from '../../components/ui/Button.jsx';
import { SilkBackground } from '../../components/ui/SilkBackground.jsx';
import { FALLBACK_PROFILE, useLandingProfile } from '../landing/api.js';
import {
  TIMEZONE_OPTIONS,
  buildMonthGrid,
  formatTimeInZone,
  getTodayWitaDateStr,
  getVisitorTimezone,
  useAvailability,
  useCreateBooking,
} from './api.js';

function formatMonthLabel(year: number, monthIndex: number, lang: string) {
  return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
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
  const { t, i18n } = useTranslation();
  const weekdays = t('contact.booking.weekdays', { returnObjects: true }) as string[];

  const bookingFormSchema = useMemo(
    () =>
      z.object({
        name: z.string().trim().min(2, t('contact.validation.nameRequired')),
        email: z.string().trim().email(t('contact.validation.emailInvalid')),
        topic: z.string().trim().min(3, t('contact.validation.topicRequired')),
      }),
    [t]
  );

  const todayWita = useMemo(() => getTodayWitaDateStr(), []);
  const [selectedDate, setSelectedDate] = useState(todayWita);
  const [viewYear, setViewYear] = useState(() => Number(todayWita.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(todayWita.slice(5, 7)) - 1);
  const [selectedSlot, setSelectedSlot] = useState<SlotOption | null>(null);
  const [visitorTz, setVisitorTz] = useState(() => getVisitorTimezone());

  const [bookingSuccess, setBookingSuccess] = useState<BookingSuccessState | null>(null);
  const [bookingConflict, setBookingConflict] = useState(false);
  const [bookingError, setBookingError] = useState('');

  const profileQuery = useLandingProfile();
  const profile = profileQuery.data || FALLBACK_PROFILE;

  const availabilityQuery = useAvailability(selectedDate);
  const bookingMutation = useCreateBooking();

  const bookingForm = useForm({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: { name: '', email: '', topic: '' },
  });

  const monthCells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const slots = availabilityQuery.data?.slots || [];

  const tzOptions = useMemo(() => {
    const exists = TIMEZONE_OPTIONS.some((o) => o.value === visitorTz);
    return exists
      ? TIMEZONE_OPTIONS
      : [{ value: visitorTz, label: t('contact.booking.localPrefix', { tz: visitorTz }) }, ...TIMEZONE_OPTIONS];
  }, [visitorTz, t]);

  function shiftMonth(delta: number) {
    const dt = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    setViewYear(dt.getUTCFullYear());
    setViewMonth(dt.getUTCMonth());
  }

  async function onBookingSubmit(values: { name: string; email: string; topic: string }) {
    setBookingError('');
    setBookingConflict(false);
    const picked = selectedSlot;
    try {
      const res = await bookingMutation.mutateAsync({
        start: picked ? picked.start : null,
        visitorTimezone: visitorTz,
        ...values,
      });
      setBookingSuccess({
        slotWita: picked ? `${selectedDate} · ${picked.labelWita} WITA` : '',
        slotLocal: picked ? formatTimeInZone(picked.start, visitorTz) : '',
        tz: visitorTz,
        booking: res.data,
      });
      setSelectedSlot(null);
      bookingForm.reset();
      if (picked) {
        availabilityQuery.refetch();
      }
    } catch (err: any) {
      if (err?.status === 409 || err?.code === 'SLOT_UNAVAILABLE') {
        setBookingConflict(true);
        setSelectedSlot(null);
        availabilityQuery.refetch();
      } else {
        setBookingError(err?.message || t('contact.booking.error'));
      }
    }
  }

  const witaClock = formatTimeInZone(new Date().toISOString(), 'Asia/Makassar');

  return (
    <div className="relative overflow-hidden bg-bg text-ink px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section">
      <SilkBackground />
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left Column: Info & Direct Links */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-sm">
            <span className="type-mono-sm uppercase text-gray-700">{t('contact.kicker')}</span>
            <h1 className="type-display-ai text-ink">{t('contact.title')}</h1>
            <p className="text-base text-gray-700 max-w-md">
              {t('contact.subtitle')}
            </p>
          </div>

          <div>
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface border border-line type-mono-sm uppercase text-ink">
              <span className="w-2 h-2 rounded-full bg-ink" aria-hidden="true" />
              <span>
                WITA {witaClock} · {(profile.location || 'BANJARMASIN, Indonesia').toUpperCase()}
              </span>
            </span>
          </div>

          <div className="flex flex-col gap-gutter-md pt-gutter-sm border-t border-line">
            <div className="flex flex-col gap-1">
              <span className="type-mono-sm uppercase text-gray-700">{t('contact.directEmail')}</span>
              <a
                href={`mailto:${profile.email || 'hello@dwiscript.my.id'}`}
                className="type-headline-md text-ink hover:bg-ink hover:text-bg px-2 py-1 -ml-2 rounded-sm w-fit transition-colors duration-150"
              >
                {profile.email || 'hello@dwiscript.my.id'} ↗
              </a>
            </div>

            {(profile.socials?.length ?? 0) > 0 && (
              <div className="flex flex-col gap-2">
                <span className="type-mono-sm uppercase text-gray-700">{t('contact.social')}</span>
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
                <span className="type-mono-sm uppercase text-gray-700">
                  {bookingSuccess.slotWita ? t('contact.booking.received') : t('contact.booking.inquiryReceived')}
                </span>
                <span className="type-mono-sm uppercase text-ink">{t('contact.booking.pending')}</span>
              </div>
              <p className="font-display text-lg font-semibold text-ink">
                {bookingSuccess.slotWita ? t('contact.booking.successTitle') : t('contact.booking.inquirySuccessTitle')}
              </p>
              {bookingSuccess.slotWita && (
                <span className="type-mono-sm uppercase text-gray-700">
                  {bookingSuccess.slotWita} · {t('contact.booking.yourTime')}: {bookingSuccess.slotLocal} ({bookingSuccess.tz})
                </span>
              )}
            </aside>
          )}
        </div>

        {/* Right Column: Compact Booking Card */}
        <div className="lg:col-span-7">
          {/* Compact Booking Card */}
          <section
            id="booking-card"
            aria-label="Book a meeting"
            className="bg-surface border border-line rounded-[14px] p-5 sm:p-6 flex flex-col gap-4 max-w-2xl"
          >
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div className="flex flex-col gap-0.5">
                <span className="type-mono-sm text-[11px] uppercase text-gray-500">
                  {t('contact.booking.kicker')}
                </span>
                <h2 className="font-display text-lg font-semibold text-ink">{t('contact.booking.title')}</h2>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="type-mono-sm text-[11px] uppercase text-gray-500 border border-line rounded-full px-2.5 py-0.5 bg-bg">
                  {t('contact.booking.optionalBadge')}
                </span>
                <span className="type-mono-sm text-[11px] uppercase text-gray-700 border border-line rounded-full px-2.5 py-0.5 bg-bg">
                  WITA
                </span>
              </div>
            </div>

            {/* Compact Month Calendar */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-ink">
                  {formatMonthLabel(viewYear, viewMonth, i18n.language)}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={t('contact.booking.prevMonth')}
                    onClick={() => shiftMonth(-1)}
                    className="w-7 h-7 rounded-full border border-line flex items-center justify-center type-mono-sm text-xs text-ink hover:bg-ink hover:text-bg"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    aria-label={t('contact.booking.nextMonth')}
                    onClick={() => shiftMonth(1)}
                    className="w-7 h-7 rounded-full border border-line flex items-center justify-center type-mono-sm text-xs text-ink hover:bg-ink hover:text-bg"
                  >
                    →
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center py-1.5 border-y border-line">
                {(Array.isArray(weekdays) ? weekdays : ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']).map((wd) => (
                  <span key={wd} className="type-mono-sm text-[10px] uppercase text-gray-700">
                    {wd}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 text-center type-mono-sm text-xs">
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
                        'h-7 w-7 mx-auto rounded-full flex items-center justify-center text-xs transition-colors duration-150',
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

            {/* Compact 30-Min Slots */}
            <div className="flex flex-col gap-1.5 pt-3 border-t border-line">
              <div className="flex items-center justify-between gap-2">
                <span className="type-mono-sm text-[11px] uppercase text-gray-700">
                  {t('contact.booking.slotsHeading', { date: selectedDate })}
                </span>
                {selectedSlot && (
                  <button
                    type="button"
                    onClick={() => setSelectedSlot(null)}
                    className="type-mono-sm text-[11px] uppercase text-gray-700 hover:text-ink underline"
                  >
                    {t('contact.booking.clearSlot')}
                  </button>
                )}
              </div>

              {availabilityQuery.isLoading ? (
                <span className="type-mono-sm text-xs text-gray-500">{t('contact.booking.loadingSlots')}</span>
              ) : slots.length === 0 ? (
                <span className="type-mono-sm text-xs text-gray-500">
                  {t('contact.booking.noSlots')}
                </span>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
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
                          'py-1.5 px-2 rounded-full border type-mono-sm text-[11px] transition-colors duration-150 flex flex-col items-center',
                          !slot.available &&
                            'bg-bg text-gray-500 border-line line-through cursor-not-allowed',
                          slot.available && isPicked && 'bg-ink text-bg border-ink',
                          slot.available && !isPicked && 'bg-surface text-ink border-line hover:border-ink'
                        )}
                      >
                        <span>{slot.labelWita} WITA</span>
                        {visitorTz !== 'Asia/Makassar' && localLabel && (
                          <span className="text-[10px] opacity-75">{localLabel}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Compact Timezone Selector */}
            <div className="flex flex-col gap-1">
              <label htmlFor="visitor-tz" className="type-mono-sm text-[11px] uppercase text-gray-700">
                {t('contact.booking.timezoneLabel')}
              </label>
              <select
                id="visitor-tz"
                value={visitorTz}
                onChange={(e) => setVisitorTz(e.target.value)}
                className="w-full bg-bg border border-line rounded px-3 py-2 type-mono-sm text-xs text-ink focus:border-ink"
              >
                {tzOptions.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    WITA (UTC+8) — {tz.label}
                  </option>
                ))}
              </select>
            </div>

            {bookingConflict && (
              <div
                role="alert"
                className="border border-ink bg-bg rounded p-3 flex items-center justify-between gap-2"
              >
                <span className="text-xs text-ink">
                  {t('contact.booking.conflictMessage')}
                </span>
                <Button
                  variant="subtle"
                  size="sm"
                  onClick={() => {
                    setBookingConflict(false);
                    availabilityQuery.refetch();
                  }}
                >
                  {t('contact.booking.refresh')}
                </Button>
              </div>
            )}

            {bookingError && (
              <div role="alert" className="border border-ink bg-bg rounded px-3 py-2 text-xs text-ink">
                {bookingError}
              </div>
            )}

            <form
              onSubmit={bookingForm.handleSubmit(onBookingSubmit)}
              noValidate
              className="flex flex-col gap-2.5 pt-3 border-t border-line"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1">
                  <label htmlFor="bk-name" className="type-mono-sm text-[11px] uppercase text-gray-700">
                    {t('contact.booking.nameLabel')}
                  </label>
                  <input
                    id="bk-name"
                    {...bookingForm.register('name')}
                    placeholder={t('contact.booking.namePlaceholder')}
                    className="w-full bg-bg border border-line rounded px-3 py-2 text-sm text-ink focus:border-ink"
                  />
                  {bookingForm.formState.errors.name && (
                    <span className="text-xs text-ink">
                      {bookingForm.formState.errors.name.message}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="bk-email" className="type-mono-sm text-[11px] uppercase text-gray-700">
                    {t('contact.booking.emailLabel')}
                  </label>
                  <input
                    id="bk-email"
                    type="email"
                    {...bookingForm.register('email')}
                    placeholder={t('contact.booking.emailPlaceholder')}
                    className="w-full bg-bg border border-line rounded px-3 py-2 text-sm text-ink focus:border-ink"
                  />
                  {bookingForm.formState.errors.email && (
                    <span className="text-xs text-ink">
                      {bookingForm.formState.errors.email.message}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="bk-topic" className="type-mono-sm text-[11px] uppercase text-gray-700">
                  {t('contact.booking.topicLabel')}
                </label>
                <input
                  id="bk-topic"
                  {...bookingForm.register('topic')}
                  placeholder={t('contact.booking.topicPlaceholder')}
                  className="w-full bg-bg border border-line rounded px-3 py-2 text-sm text-ink focus:border-ink"
                />
                {bookingForm.formState.errors.topic && (
                  <span className="text-xs text-ink">
                    {bookingForm.formState.errors.topic.message}
                  </span>
                )}
              </div>

              <div className="pt-1">
                <Button type="submit" size="md" className="w-full" disabled={bookingMutation.isPending}>
                  <span>
                    {bookingMutation.isPending
                      ? t('contact.booking.submitting')
                      : selectedSlot
                        ? t('contact.booking.submit')
                        : t('contact.booking.submitInquiry')}
                  </span>
                  <span aria-hidden="true" className="type-mono-sm">
                    ↗
                  </span>
                </Button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
