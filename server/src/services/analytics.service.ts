import { BetaAnalyticsDataClient } from '@google-analytics/data';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { AppError } from '../utils/AppError.js';

export type AnalyticsRange = '7d' | '28d' | '90d';

const RANGE_DAYS: Record<AnalyticsRange, number> = {
  '7d': 7,
  '28d': 28,
  '90d': 90,
};

const REPORT_CACHE_TTL_MS = 5 * 60_000;
const REALTIME_CACHE_TTL_MS = 30_000;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();
let cachedClient: BetaAnalyticsDataClient | null = null;
let cachedCredHash = '';

function getConfiguredClient(): { client: BetaAnalyticsDataClient; property: string } | null {
  const propertyId = env.GA_PROPERTY_ID.trim();
  const rawCreds = env.GA_CREDENTIALS.trim();
  if (!propertyId || !rawCreds) {
    return null;
  }

  let parsed: { client_email?: string; private_key?: string };
  try {
    parsed = JSON.parse(rawCreds) as { client_email?: string; private_key?: string };
  } catch {
    logger.warn('GA_CREDENTIALS is not valid JSON');
    return null;
  }

  if (!parsed.client_email || !parsed.private_key) {
    logger.warn('GA_CREDENTIALS missing client_email or private_key');
    return null;
  }

  const credSignature = `${propertyId}:${parsed.client_email}`;
  if (!cachedClient || cachedCredHash !== credSignature) {
    cachedClient = new BetaAnalyticsDataClient({
      credentials: {
        client_email: parsed.client_email,
        private_key: parsed.private_key.replace(/\\n/g, '\n'),
      },
    });
    cachedCredHash = credSignature;
  }

  return {
    client: cachedClient,
    property: propertyId.startsWith('properties/') ? propertyId : `properties/${propertyId}`,
  };
}

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T, ttlMs: number): T {
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}

function toNum(value: string | null | undefined): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function pctDelta(current: number, previous: number): number {
  if (previous <= 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

function formatGaDate(yyyymmdd: string): string {
  if (yyyymmdd.length !== 8) return yyyymmdd;
  return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
}

function mapGaError(err: unknown): never {
  const message = err instanceof Error ? err.message : 'Google Analytics request failed';
  logger.warn({ err: message }, 'GA4 Data API error');
  throw new AppError(`Google Analytics error: ${message}`, {
    statusCode: 502,
    code: 'GA_API_ERROR',
  });
}

export function clearAnalyticsCache(): void {
  cache.clear();
  cachedClient = null;
  cachedCredHash = '';
}

export async function getAnalyticsSummary(range: AnalyticsRange) {
  const cfg = getConfiguredClient();
  if (!cfg) {
    return {
      configured: false,
      range,
      metrics: null,
    };
  }

  const cacheKey = `summary:${range}`;
  const hit = getCached<Record<string, unknown>>(cacheKey);
  if (hit) return hit;

  const days = RANGE_DAYS[range];
  try {
    const [response] = await cfg.client.runReport({
      property: cfg.property,
      dateRanges: [
        { startDate: `${days}daysAgo`, endDate: 'today' },
        { startDate: `${days * 2}daysAgo`, endDate: `${days + 1}daysAgo` },
      ],
      metrics: [
        { name: 'activeUsers' },
        { name: 'sessions' },
        { name: 'screenPageViews' },
        { name: 'averageSessionDuration' },
        { name: 'bounceRate' },
      ],
    });

    const rows = response.rows ?? [];
    const curRow = rows[0]?.metricValues ?? [];
    const prevRow = rows[1]?.metricValues ?? [];

    const activeUsers = toNum(curRow[0]?.value);
    const sessions = toNum(curRow[1]?.value);
    const screenPageViews = toNum(curRow[2]?.value);
    const averageSessionDuration = toNum(curRow[3]?.value);
    const bounceRate = toNum(curRow[4]?.value) * 100;

    const prevActiveUsers = toNum(prevRow[0]?.value);
    const prevSessions = toNum(prevRow[1]?.value);
    const prevPageViews = toNum(prevRow[2]?.value);
    const prevAvgDuration = toNum(prevRow[3]?.value);
    const prevBounceRate = toNum(prevRow[4]?.value) * 100;

    return setCached(
      cacheKey,
      {
        configured: true,
        range,
        metrics: {
          activeUsers: {
            value: activeUsers,
            delta: pctDelta(activeUsers, prevActiveUsers),
          },
          sessions: {
            value: sessions,
            delta: pctDelta(sessions, prevSessions),
          },
          screenPageViews: {
            value: screenPageViews,
            delta: pctDelta(screenPageViews, prevPageViews),
          },
          averageSessionDuration: {
            value: Math.round(averageSessionDuration),
            delta: pctDelta(averageSessionDuration, prevAvgDuration),
          },
          bounceRate: {
            value: Number(bounceRate.toFixed(1)),
            delta: pctDelta(bounceRate, prevBounceRate),
          },
        },
      },
      REPORT_CACHE_TTL_MS
    );
  } catch (err) {
    mapGaError(err);
  }
}

export async function getAnalyticsTimeseries(range: AnalyticsRange) {
  const cfg = getConfiguredClient();
  if (!cfg) {
    return {
      configured: false,
      range,
      points: [],
    };
  }

  const cacheKey = `timeseries:${range}`;
  const hit = getCached<Record<string, unknown>>(cacheKey);
  if (hit) return hit;

  const days = RANGE_DAYS[range];
  try {
    const [response] = await cfg.client.runReport({
      property: cfg.property,
      dateRanges: [{ startDate: `${days}daysAgo`, endDate: 'today' }],
      dimensions: [{ name: 'date' }],
      metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }],
      orderBys: [{ dimension: { dimensionName: 'date' } }],
    });

    const points = (response.rows ?? []).map((row) => ({
      date: formatGaDate(row.dimensionValues?.[0]?.value ?? ''),
      pageViews: toNum(row.metricValues?.[0]?.value),
      activeUsers: toNum(row.metricValues?.[1]?.value),
    }));

    return setCached(
      cacheKey,
      {
        configured: true,
        range,
        points,
      },
      REPORT_CACHE_TTL_MS
    );
  } catch (err) {
    mapGaError(err);
  }
}

export async function getAnalyticsTopPages(range: AnalyticsRange) {
  const cfg = getConfiguredClient();
  if (!cfg) {
    return {
      configured: false,
      range,
      pages: [],
    };
  }

  const cacheKey = `top-pages:${range}`;
  const hit = getCached<Record<string, unknown>>(cacheKey);
  if (hit) return hit;

  const days = RANGE_DAYS[range];
  try {
    const [response] = await cfg.client.runReport({
      property: cfg.property,
      dateRanges: [{ startDate: `${days}daysAgo`, endDate: 'today' }],
      dimensions: [{ name: 'pagePath' }],
      metrics: [{ name: 'screenPageViews' }],
      orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
      limit: 5,
    });

    const pages = (response.rows ?? []).map((row) => ({
      pagePath: row.dimensionValues?.[0]?.value ?? '/',
      views: toNum(row.metricValues?.[0]?.value),
    }));

    return setCached(
      cacheKey,
      {
        configured: true,
        range,
        pages,
      },
      REPORT_CACHE_TTL_MS
    );
  } catch (err) {
    mapGaError(err);
  }
}

export async function getAnalyticsCountries(range: AnalyticsRange) {
  const cfg = getConfiguredClient();
  if (!cfg) {
    return {
      configured: false,
      range,
      countries: [],
    };
  }

  const cacheKey = `countries:${range}`;
  const hit = getCached<Record<string, unknown>>(cacheKey);
  if (hit) return hit;

  const days = RANGE_DAYS[range];
  try {
    const [response] = await cfg.client.runReport({
      property: cfg.property,
      dateRanges: [{ startDate: `${days}daysAgo`, endDate: 'today' }],
      dimensions: [{ name: 'country' }],
      metrics: [{ name: 'activeUsers' }],
      orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }],
      limit: 5,
    });

    const countries = (response.rows ?? []).map((row) => ({
      country: row.dimensionValues?.[0]?.value ?? 'Unknown',
      activeUsers: toNum(row.metricValues?.[0]?.value),
    }));

    return setCached(
      cacheKey,
      {
        configured: true,
        range,
        countries,
      },
      REPORT_CACHE_TTL_MS
    );
  } catch (err) {
    mapGaError(err);
  }
}

export async function getAnalyticsRealtime() {
  const cfg = getConfiguredClient();
  if (!cfg) {
    return {
      configured: false,
      activeUsers: 0,
    };
  }

  const cacheKey = 'realtime';
  const hit = getCached<Record<string, unknown>>(cacheKey);
  if (hit) return hit;

  try {
    const [response] = await cfg.client.runRealtimeReport({
      property: cfg.property,
      metrics: [{ name: 'activeUsers' }],
    });

    const activeUsers = toNum(response.rows?.[0]?.metricValues?.[0]?.value);

    return setCached(
      cacheKey,
      {
        configured: true,
        activeUsers,
      },
      REALTIME_CACHE_TTL_MS
    );
  } catch (err) {
    mapGaError(err);
  }
}
