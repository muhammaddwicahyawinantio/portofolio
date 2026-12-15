import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApi, type AnalyticsRange } from '../api.js';
import { Bone, Count, Delta, Land } from '../ui/primitives.jsx';
import { PillTabs, type PillItem } from '../ui/controls.jsx';
import { EXPO } from '../ui/motion.js';

const RANGE_ITEMS: PillItem<AnalyticsRange>[] = [
  { id: '7d', label: '7D' },
  { id: '28d', label: '28D' },
  { id: '90d', label: '90D' },
];

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}m ${String(rem).padStart(2, '0')}s`;
}

function formatShortDate(iso: string): string {
  if (!iso || iso.length < 10) return iso;
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

export function AdminAnalyticsSection() {
  const [range, setRange] = useState<AnalyticsRange>('7d');
  const reduce = useReducedMotion();

  const summaryQuery = useQuery({
    queryKey: ['admin', 'analytics', 'summary', range],
    queryFn: async () => (await adminApi.analyticsSummary(range)).data,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const timeseriesQuery = useQuery({
    queryKey: ['admin', 'analytics', 'timeseries', range],
    queryFn: async () => (await adminApi.analyticsTimeseries(range)).data,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const topPagesQuery = useQuery({
    queryKey: ['admin', 'analytics', 'top-pages', range],
    queryFn: async () => (await adminApi.analyticsTopPages(range)).data,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const countriesQuery = useQuery({
    queryKey: ['admin', 'analytics', 'countries', range],
    queryFn: async () => (await adminApi.analyticsCountries(range)).data,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const realtimeQuery = useQuery({
    queryKey: ['admin', 'analytics', 'realtime'],
    queryFn: async () => (await adminApi.analyticsRealtime()).data,
    refetchInterval: 30_000,
    staleTime: 25_000,
    retry: false,
  });

  const isLoading = summaryQuery.isLoading || timeseriesQuery.isLoading;
  const hasError =
    summaryQuery.isError ||
    timeseriesQuery.isError ||
    topPagesQuery.isError ||
    countriesQuery.isError;
  const isUnconfigured = summaryQuery.data?.configured === false;

  const metrics = summaryQuery.data?.metrics ?? null;
  const points = timeseriesQuery.data?.points ?? [];
  const pages = topPagesQuery.data?.pages ?? [];
  const countries = countriesQuery.data?.countries ?? [];
  const liveUsers = realtimeQuery.data?.activeUsers ?? 0;

  const maxPageViews = Math.max(1, ...pages.map((p) => p.views));
  const maxCountryUsers = Math.max(1, ...countries.map((c) => c.activeUsers));

  const statCards = [
    {
      label: 'ACTIVE USERS',
      value: metrics?.activeUsers.value ?? 0,
      delta: metrics?.activeUsers.delta ?? 0,
      format: (n: number) => Math.round(n).toLocaleString('en-US'),
    },
    {
      label: 'SESSIONS',
      value: metrics?.sessions.value ?? 0,
      delta: metrics?.sessions.delta ?? 0,
      format: (n: number) => Math.round(n).toLocaleString('en-US'),
    },
    {
      label: 'PAGE VIEWS',
      value: metrics?.screenPageViews.value ?? 0,
      delta: metrics?.screenPageViews.delta ?? 0,
      format: (n: number) => Math.round(n).toLocaleString('en-US'),
    },
    {
      label: 'AVG. SESSION',
      value: metrics?.averageSessionDuration.value ?? 0,
      delta: metrics?.averageSessionDuration.delta ?? 0,
      format: formatDuration,
    },
  ];

  return (
    <section aria-label="Google Analytics 4" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-3">
          <span className="type-mono-sm uppercase text-gray-700">ANALYTICS</span>
          {!isUnconfigured && (
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-line bg-surface type-mono-sm uppercase text-ink tabular-nums"
              title="Active users in the last 30 minutes"
            >
              <span className="adm-dot adm-dot-on adm-live-dot" aria-hidden="true" />
              <span>LIVE NOW</span>
              <span className="font-semibold">{liveUsers}</span>
            </span>
          )}
        </div>

        <PillTabs
          items={RANGE_ITEMS}
          value={range}
          onSelect={setRange}
          label="Analytics date range"
          variant="ink"
        />
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="bg-surface border border-line rounded p-4 flex flex-col gap-3">
                <Bone className="h-3 w-24" />
                <Bone className="h-9 w-20" />
              </div>
            ))}
          </div>
          <div className="bg-surface border border-line rounded p-4 h-[280px] flex flex-col justify-between">
            <Bone className="h-3 w-36" />
            <Bone className="h-[210px] w-full rounded" />
          </div>
        </div>
      ) : hasError ? (
        <div className="bg-surface border border-line rounded p-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="type-mono-sm uppercase text-ink">Gagal memuat data Analytics</span>
            <span className="text-sm text-gray-700">
              {(summaryQuery.error as Error)?.message ||
                'Periksa koneksi atau izin Viewer service account pada property GA4.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              void summaryQuery.refetch();
              void timeseriesQuery.refetch();
              void topPagesQuery.refetch();
              void countriesQuery.refetch();
            }}
            className="px-4 py-1.5 rounded-full border border-line bg-bg type-mono-sm uppercase text-ink hover:border-ink transition-colors"
          >
            Retry
          </button>
        </div>
      ) : isUnconfigured ? (
        <div className="bg-surface border border-line rounded p-6 flex flex-col gap-1.5">
          <span className="type-mono-sm uppercase text-ink">Analytics belum dikonfigurasi</span>
          <span className="text-sm text-gray-700">
            Isi <code className="type-mono-sm">GA_PROPERTY_ID</code> dan{' '}
            <code className="type-mono-sm">GA_CREDENTIALS</code> pada server env untuk menampilkan
            metrik GA4.
          </span>
        </div>
      ) : (
        <>
          {/* 4 Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map((card, i) => (
              <Land
                key={card.label}
                i={i}
                as="div"
                className="bg-surface border border-line rounded p-4 flex flex-col gap-2 hover:border-ink transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="type-mono-sm uppercase text-gray-700">{card.label}</span>
                  <Delta value={card.delta} />
                </div>
                <Count
                  value={card.value}
                  format={card.format}
                  delay={0.08 + i * 0.05}
                  className="font-display text-3xl font-semibold text-ink tabular-nums"
                />
              </Land>
            ))}
          </div>

          {/* Daily Traffic Chart */}
          <Land
            i={4}
            as="div"
            className="bg-surface border border-line rounded p-4 sm:p-5 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="type-mono-sm uppercase text-gray-700">
                DAILY TRAFFIC · {range.toUpperCase()}
              </span>
              {metrics && (
                <span className="type-mono-sm uppercase text-gray-700 tabular-nums">
                  BOUNCE {metrics.bounceRate.value}%
                </span>
              )}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={range}
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.25, ease: EXPO }}
                className="w-full h-[240px]"
              >
                {points.length === 0 ? (
                  <div className="w-full h-full flex items-center justify-center border border-dashed border-line rounded">
                    <span className="type-mono-sm uppercase text-gray-700">Belum ada data</span>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={points} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gaViewsFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="currentColor" stopOpacity={0.22} />
                          <stop offset="100%" stopColor="currentColor" stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(138,138,138,0.2)" vertical={false} />
                      <XAxis
                        dataKey="date"
                        tickFormatter={formatShortDate}
                        tick={{ fontSize: 11, fill: '#8A8A8A', fontFamily: 'JetBrains Mono, monospace' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#8A8A8A', fontFamily: 'JetBrains Mono, monospace' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#141414',
                          borderColor: '#262626',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontFamily: 'JetBrains Mono, monospace',
                          color: '#FAFAFA',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="pageViews"
                        name="Page Views"
                        stroke="#FAFAFA"
                        strokeWidth={1.75}
                        fill="url(#gaViewsFill)"
                        isAnimationActive={!reduce}
                        animationDuration={500}
                      />
                      <Area
                        type="monotone"
                        dataKey="activeUsers"
                        name="Users"
                        stroke="#8A8A8A"
                        strokeWidth={1.5}
                        fill="transparent"
                        isAnimationActive={!reduce}
                        animationDuration={500}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </motion.div>
            </AnimatePresence>
          </Land>

          {/* Top Pages & Top Countries */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Land i={5} as="div" className="bg-surface border border-line rounded p-4 sm:p-5 flex flex-col gap-3">
              <span className="type-mono-sm uppercase text-gray-700">TOP PAGES</span>
              {pages.length === 0 ? (
                <span className="type-mono-sm uppercase text-gray-700 py-6 text-center">
                  Belum ada data
                </span>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {pages.map((p) => (
                    <li key={p.pagePath} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="type-mono-sm text-ink truncate">{p.pagePath}</span>
                        <span className="type-mono-sm text-gray-700 tabular-nums shrink-0">
                          {p.views.toLocaleString('en-US')}
                        </span>
                      </div>
                      <div className="h-1 w-full rounded-full bg-bg overflow-hidden">
                        <div
                          className="h-full bg-ink transition-transform duration-300 ease-out origin-left"
                          style={{ transform: `scaleX(${Math.max(0.04, p.views / maxPageViews)})` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Land>

            <Land i={6} as="div" className="bg-surface border border-line rounded p-4 sm:p-5 flex flex-col gap-3">
              <span className="type-mono-sm uppercase text-gray-700">TOP COUNTRIES</span>
              {countries.length === 0 ? (
                <span className="type-mono-sm uppercase text-gray-700 py-6 text-center">
                  Belum ada data
                </span>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {countries.map((c) => (
                    <li key={c.country} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-ink truncate">{c.country}</span>
                        <span className="type-mono-sm text-gray-700 tabular-nums shrink-0">
                          {c.activeUsers.toLocaleString('en-US')}
                        </span>
                      </div>
                      <div className="h-1 w-full rounded-full bg-bg overflow-hidden">
                        <div
                          className="h-full bg-ink transition-transform duration-300 ease-out origin-left"
                          style={{
                            transform: `scaleX(${Math.max(0.04, c.activeUsers / maxCountryUsers)})`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Land>
          </div>
        </>
      )}
    </section>
  );
}
