import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Draggable } from 'gsap/Draggable';
import { Observer } from 'gsap/Observer';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';

let pluginsRegistered = false;

/**
 * Single registration entry point for GSAP and all plugins across the client app.
 * Safe in SSR/jsdom test environments.
 */
export function ensureGsapPlugins() {
  if (pluginsRegistered) return;
  if (typeof window !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger, Draggable, Observer, SplitText, useGSAP);
    ScrollTrigger.config({ ignoreMobileResize: true });
    pluginsRegistered = true;
  }
}

ensureGsapPlugins();

/**
 * Refresh ScrollTrigger once web fonts finish loading so pin measurements
 * and SplitText/bounding boxes never use fallback font metrics.
 */
export function scheduleFontReadyRefresh() {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  void document.fonts.ready.then(() => {
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  });
}

let imageRefreshTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Debounced ScrollTrigger refresh for async project image loads.
 */
export function requestScrollTriggerRefresh(delayMs = 80) {
  if (typeof window === 'undefined') return;
  if (imageRefreshTimer) {
    clearTimeout(imageRefreshTimer);
  }
  imageRefreshTimer = setTimeout(() => {
    imageRefreshTimer = null;
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  }, delayMs);
}

export { gsap, ScrollTrigger, Draggable, Observer, SplitText, useGSAP };
