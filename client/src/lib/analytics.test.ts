import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { isAdminPath, resetAnalyticsTrackerForTest, trackPageView } from './analytics.js';

describe('GA4 frontend tracker', () => {
  beforeEach(() => {
    resetAnalyticsTrackerForTest();
    vi.stubEnv('VITE_GA_ID', 'G-TEST12345');
    delete window.gtag;
    window.dataLayer = [];
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    document.querySelectorAll('script[data-ga-id]').forEach((s) => s.remove());
  });

  it('identifies /admin and /admin/* routes accurately', () => {
    expect(isAdminPath('/admin')).toBe(true);
    expect(isAdminPath('/admin/overview')).toBe(true);
    expect(isAdminPath('/works')).toBe(false);
    expect(isAdminPath('/')).toBe(false);
  });

  it('never tracks /admin/* routes and sends manual page_view on public routes', () => {
    trackPageView('/admin');
    trackPageView('/admin/projects');
    expect(window.gtag).toBeUndefined();

    const gtagSpy = vi.fn();
    window.gtag = gtagSpy;
    trackPageView('/works', '?view=slider', 'Works');
    expect(gtagSpy).toHaveBeenCalledWith('event', 'page_view', {
      page_path: '/works?view=slider',
      page_title: 'Works',
    });
  });
});
