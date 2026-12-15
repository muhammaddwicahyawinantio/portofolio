import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getAnalyticsCountries,
  getAnalyticsRealtime,
  getAnalyticsSummary,
  getAnalyticsTimeseries,
  getAnalyticsTopPages,
  type AnalyticsRange,
} from '../services/analytics.service.js';

export const summary = asyncHandler(async (req, res) => {
  const range = (req.validated?.query?.range || '7d') as AnalyticsRange;
  const data = await getAnalyticsSummary(range);
  res.status(200).json({ data, error: null });
});

export const timeseries = asyncHandler(async (req, res) => {
  const range = (req.validated?.query?.range || '7d') as AnalyticsRange;
  const data = await getAnalyticsTimeseries(range);
  res.status(200).json({ data, error: null });
});

export const topPages = asyncHandler(async (req, res) => {
  const range = (req.validated?.query?.range || '7d') as AnalyticsRange;
  const data = await getAnalyticsTopPages(range);
  res.status(200).json({ data, error: null });
});

export const countries = asyncHandler(async (req, res) => {
  const range = (req.validated?.query?.range || '7d') as AnalyticsRange;
  const data = await getAnalyticsCountries(range);
  res.status(200).json({ data, error: null });
});

export const realtime = asyncHandler(async (_req, res) => {
  const data = await getAnalyticsRealtime();
  res.status(200).json({ data, error: null });
});
