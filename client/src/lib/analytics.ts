declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let initializedForId = '';
let lastTrackedPath = '';

export function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

function ensureGtagLoaded(measurementId: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  if (initializedForId === measurementId && typeof window.gtag === 'function') {
    return true;
  }

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer!.push(args);
    };
  }

  const existingScript = document.querySelector<HTMLScriptElement>(
    `script[data-ga-id="${measurementId}"]`
  );
  if (!existingScript) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    script.setAttribute('data-ga-id', measurementId);
    document.head.appendChild(script);
  }

  window.gtag('js', new Date());
  window.gtag('config', measurementId, { send_page_view: false });
  initializedForId = measurementId;
  return true;
}

function getMeasurementId(): string {
  return (
    import.meta.env.VITE_GA_ID ||
    import.meta.env.VITE_GA_MEASUREMENT_ID ||
    ''
  ).trim();
}

function isLocalhostRuntime(): boolean {
  if (import.meta.env.MODE === 'test') return false;
  if (import.meta.env.DEV) return true;
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '::1';
}

export function trackPageView(pathname: string, search = '', title?: string): void {
  const measurementId = getMeasurementId();
  if (!measurementId || isAdminPath(pathname) || isLocalhostRuntime()) {
    return;
  }

  const fullPath = `${pathname}${search}`;
  if (fullPath === lastTrackedPath) {
    return;
  }
  lastTrackedPath = fullPath;

  if (!ensureGtagLoaded(measurementId) || typeof window.gtag !== 'function') {
    return;
  }

  window.gtag('event', 'page_view', {
    page_path: fullPath,
    page_title: title || (typeof document !== 'undefined' ? document.title : ''),
  });
}

export function trackEvent(eventName: string, params: Record<string, unknown> = {}): void {
  const measurementId = getMeasurementId();
  if (!measurementId || isLocalhostRuntime() || typeof window === 'undefined') {
    return;
  }
  if (isAdminPath(window.location.pathname)) {
    return;
  }
  if (!ensureGtagLoaded(measurementId) || typeof window.gtag !== 'function') {
    return;
  }
  window.gtag('event', eventName, params);
}

export function resetAnalyticsTrackerForTest(): void {
  initializedForId = '';
  lastTrackedPath = '';
}
