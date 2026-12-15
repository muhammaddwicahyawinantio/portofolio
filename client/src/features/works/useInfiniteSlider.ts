import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from '../../lib/reducedMotion.js';

export const SLIDER_CONFIG = {
  SPEED: 0.75,
  LERP: 0.05,
  DRAG_LERP: 0.22,
  BUFFER: 3,
  MAXV: 150,
  SNAP_MS: 500,
  IDLE_SNAP_MS: 100,
  PARALLAX: 0.15,
  IMG_LERP: 0.1,
  IMG_SCALE: 1.35,
  DRAG_THRESHOLD: 6,
} as const;

export function wrapIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return ((index % count) + count) % count;
}

interface SliderRefsState {
  currentY: number;
  targetY: number;
  H: number;
  mmH: number;
  drag: boolean;
  snap: boolean;
  snapStart: number;
  snapFrom: number;
  snapTo: number;
  lastInteraction: number;
  active: number;
  center: number | null;
  moved: number;
  startY: number;
  startTargetY: number;
  trail: Array<{ y: number; t: number }>;
}

export interface UseInfiniteSliderOptions {
  count: number;
  isOverlayOpen: boolean;
  onActivate: (wrappedIndex: number) => void;
  onFirstInteract?: () => void;
}

export function useInfiniteSlider({
  count,
  isOverlayOpen,
  onActivate,
  onFirstInteract,
}: UseInfiniteSliderOptions) {
  const reducedMotion = useReducedMotion();

  const stageRef = useRef<HTMLElement | null>(null);
  const mmThumbRef = useRef<HTMLDivElement | null>(null);
  const requestRef = useRef<number | null>(null);

  const panelNodesRef = useRef<Map<number, HTMLLIElement>>(new Map());
  const panelImgNodesRef = useRef<Map<number, HTMLImageElement | null>>(new Map());
  const panelParallaxRef = useRef<Map<number, number>>(new Map());

  const thumbNodesRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const thumbImgNodesRef = useRef<Map<number, HTMLImageElement | null>>(new Map());
  const thumbParallaxRef = useRef<Map<number, number>>(new Map());

  const infoLeftNodesRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const infoRightNodesRef = useRef<Map<number, HTMLDivElement>>(new Map());

  const isOverlayOpenRef = useRef(isOverlayOpen);
  const onActivateRef = useRef(onActivate);
  const onFirstInteractRef = useRef(onFirstInteract);
  const reducedMotionRef = useRef(reducedMotion);

  useEffect(() => {
    isOverlayOpenRef.current = isOverlayOpen;
    onActivateRef.current = onActivate;
    onFirstInteractRef.current = onFirstInteract;
    reducedMotionRef.current = reducedMotion;
  }, [isOverlayOpen, onActivate, onFirstInteract, reducedMotion]);

  const stateRef = useRef<SliderRefsState>({
    currentY: 0,
    targetY: 0,
    H: typeof window !== 'undefined' ? window.innerHeight : 800,
    mmH: 150,
    drag: false,
    snap: false,
    snapStart: 0,
    snapFrom: 0,
    snapTo: 0,
    lastInteraction: 0,
    active: 0,
    center: null,
    moved: 0,
    startY: 0,
    startTargetY: 0,
    trail: [],
  });

  const [range, setRange] = useState<{ lo: number; hi: number }>({
    lo: -SLIDER_CONFIG.BUFFER,
    hi: SLIDER_CONFIG.BUFFER,
  });
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const visibleIndices = useMemo(() => {
    if (count <= 0) return [];
    const list: number[] = [];
    for (let i = range.lo; i <= range.hi; i += 1) {
      list.push(i);
    }
    return list;
  }, [count, range.lo, range.hi]);

  const registerPanelRef = useCallback((virtualIndex: number) => {
    return (el: HTMLLIElement | null) => {
      if (el) {
        panelNodesRef.current.set(virtualIndex, el);
      } else {
        panelNodesRef.current.delete(virtualIndex);
        panelImgNodesRef.current.delete(virtualIndex);
        panelParallaxRef.current.delete(virtualIndex);
      }
    };
  }, []);

  const registerPanelImgRef = useCallback((virtualIndex: number) => {
    return (el: HTMLImageElement | null) => {
      if (el) {
        panelImgNodesRef.current.set(virtualIndex, el);
      } else {
        panelImgNodesRef.current.delete(virtualIndex);
      }
    };
  }, []);

  const registerThumbRef = useCallback((virtualIndex: number) => {
    return (el: HTMLDivElement | null) => {
      if (el) {
        thumbNodesRef.current.set(virtualIndex, el);
      } else {
        thumbNodesRef.current.delete(virtualIndex);
        thumbImgNodesRef.current.delete(virtualIndex);
        thumbParallaxRef.current.delete(virtualIndex);
      }
    };
  }, []);

  const registerThumbImgRef = useCallback((virtualIndex: number) => {
    return (el: HTMLImageElement | null) => {
      if (el) {
        thumbImgNodesRef.current.set(virtualIndex, el);
      } else {
        thumbImgNodesRef.current.delete(virtualIndex);
      }
    };
  }, []);

  const registerInfoLeftRef = useCallback((virtualIndex: number) => {
    return (el: HTMLDivElement | null) => {
      if (el) {
        infoLeftNodesRef.current.set(virtualIndex, el);
      } else {
        infoLeftNodesRef.current.delete(virtualIndex);
      }
    };
  }, []);

  const registerInfoRightRef = useCallback((virtualIndex: number) => {
    return (el: HTMLDivElement | null) => {
      if (el) {
        infoRightNodesRef.current.set(virtualIndex, el);
      } else {
        infoRightNodesRef.current.delete(virtualIndex);
      }
    };
  }, []);

  const snapToPosition = useCallback((to: number) => {
    const s = stateRef.current;
    if (reducedMotionRef.current) {
      s.snap = false;
      s.targetY = to;
      s.currentY = to;
      return;
    }
    s.snap = true;
    s.snapStart = performance.now();
    s.snapFrom = s.targetY;
    s.snapTo = to;
  }, []);

  const goToVirtualIndex = useCallback(
    (virtualIndex: number) => {
      const s = stateRef.current;
      s.lastInteraction = performance.now();
      onFirstInteractRef.current?.();
      snapToPosition(-virtualIndex * s.H);
    },
    [snapToPosition]
  );

  const measure = useCallback(() => {
    const s = stateRef.current;
    const stageH = stageRef.current?.clientHeight;
    const mmH = mmThumbRef.current?.clientHeight;
    if (stageH && stageH > 0) s.H = stageH;
    if (mmH && mmH > 0) s.mmH = mmH;
  }, []);

  useEffect(() => {
    if (count <= 0) return undefined;

    const stage = stageRef.current;
    if (!stage) return undefined;

    measure();
    stateRef.current.lastInteraction = performance.now();

    const applyParallax = (
      img: HTMLImageElement | null | undefined,
      store: Map<number, number>,
      key: number,
      target: number
    ) => {
      if (!img) return;
      const prev = store.get(key);
      const next =
        prev === undefined || reducedMotionRef.current
          ? target
          : prev + (target - prev) * SLIDER_CONFIG.IMG_LERP;
      store.set(key, next);
      img.style.transform = `translate3d(0,${next.toFixed(2)}px,0) scale(${SLIDER_CONFIG.IMG_SCALE})`;
    };

    const placeAll = () => {
      const s = stateRef.current;
      if (s.H <= 0) return;
      const mY = (s.currentY * s.mmH) / s.H;

      panelNodesRef.current.forEach((el, i) => {
        el.style.transform = `translate3d(0,${(i * s.H + s.currentY).toFixed(2)}px,0)`;
        applyParallax(
          panelImgNodesRef.current.get(i),
          panelParallaxRef.current,
          i,
          (-s.currentY - i * s.H) * SLIDER_CONFIG.PARALLAX
        );
      });

      thumbNodesRef.current.forEach((el, i) => {
        el.style.transform = `translate3d(0,${(i * s.mmH + mY).toFixed(2)}px,0)`;
        applyParallax(
          thumbImgNodesRef.current.get(i),
          thumbParallaxRef.current,
          i,
          (-mY - i * s.mmH) * SLIDER_CONFIG.PARALLAX
        );
      });

      infoLeftNodesRef.current.forEach((el, i) => {
        el.style.transform = `translate3d(0,${(i * s.mmH + mY).toFixed(2)}px,0)`;
      });

      infoRightNodesRef.current.forEach((el, i) => {
        el.style.transform = `translate3d(0,${(i * s.mmH + mY).toFixed(2)}px,0)`;
      });
    };

    const tick = (t: number) => {
      const s = stateRef.current;
      if (s.H > 0) {
        if (!s.snap && !s.drag && t - s.lastInteraction > SLIDER_CONFIG.IDLE_SNAP_MS) {
          const nearest = -Math.round(-s.targetY / s.H) * s.H;
          if (Math.abs(s.targetY - nearest) > 1) {
            snapToPosition(nearest);
          }
        }

        if (s.snap) {
          const p = Math.min((t - s.snapStart) / SLIDER_CONFIG.SNAP_MS, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          s.targetY = s.snapFrom + (s.snapTo - s.snapFrom) * eased;
          if (p >= 1) s.snap = false;
        }

        const lerpFactor = s.drag
          ? SLIDER_CONFIG.DRAG_LERP
          : reducedMotionRef.current
            ? 1
            : SLIDER_CONFIG.LERP;
        s.currentY += (s.targetY - s.currentY) * lerpFactor;

        const center = Math.round(-s.currentY / s.H);
        if (center !== s.center) {
          s.center = center;
          setRange({
            lo: center - SLIDER_CONFIG.BUFFER,
            hi: center + SLIDER_CONFIG.BUFFER,
          });
        }

        const nextActive = Math.round(-s.targetY / s.H);
        if (nextActive !== s.active) {
          s.active = nextActive;
          setActiveIndex(nextActive);
        }

        placeAll();
      }

      requestRef.current = window.requestAnimationFrame(tick);
    };

    requestRef.current = window.requestAnimationFrame(tick);

    const markTouch = () => {
      stateRef.current.lastInteraction = performance.now();
      onFirstInteractRef.current?.();
    };

    const handleWheel = (e: WheelEvent) => {
      if (isOverlayOpenRef.current) return;
      e.preventDefault();
      stateRef.current.snap = false;
      markTouch();
      const normalized = e.deltaY * (e.deltaMode === 1 ? 16 : 1) * SLIDER_CONFIG.SPEED;
      const clamped = Math.max(-SLIDER_CONFIG.MAXV, Math.min(SLIDER_CONFIG.MAXV, normalized));
      stateRef.current.targetY -= clamped;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (isOverlayOpenRef.current || e.button > 0) return;
      const s = stateRef.current;
      s.drag = true;
      s.snap = false;
      s.moved = 0;
      s.startY = e.clientY;
      s.startTargetY = s.targetY;
      s.trail = [{ y: e.clientY, t: e.timeStamp }];
      stage.classList.add('is-dragging');
      markTouch();
    };

    const handlePointerMove = (e: PointerEvent) => {
      const s = stateRef.current;
      if (!s.drag) return;
      const dy = e.clientY - s.startY;
      s.moved = Math.max(s.moved, Math.abs(dy));
      s.targetY = s.startTargetY + dy * 1.5;
      markTouch();
      s.trail.push({ y: e.clientY, t: e.timeStamp });
      while (s.trail.length > 1 && e.timeStamp - s.trail[0].t > 120) {
        s.trail.shift();
      }
    };

    const handlePointerUp = () => {
      const s = stateRef.current;
      if (!s.drag) return;
      s.drag = false;
      stage.classList.remove('is-dragging');
      const a = s.trail[0];
      const b = s.trail[s.trail.length - 1];
      if (a && b && b.t > a.t && s.moved > SLIDER_CONFIG.DRAG_THRESHOLD) {
        const momentum = ((b.y - a.y) / (b.t - a.t)) * 220;
        s.targetY += Math.max(-s.H, Math.min(s.H, momentum));
      }
      s.lastInteraction = performance.now();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isOverlayOpenRef.current) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        goToVirtualIndex(stateRef.current.active + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        goToVirtualIndex(stateRef.current.active - 1);
      }
    };

    const handleResize = () => {
      measure();
      const s = stateRef.current;
      s.targetY = -s.active * s.H;
      s.currentY = s.targetY;
      s.snap = false;
      s.center = null;
      panelParallaxRef.current.clear();
      thumbParallaxRef.current.clear();
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    stage.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);

    return () => {
      if (requestRef.current !== null) {
        window.cancelAnimationFrame(requestRef.current);
        requestRef.current = null;
      }
      window.removeEventListener('wheel', handleWheel);
      stage.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [count, goToVirtualIndex, measure, snapToPosition]);

  const handlePanelClick = useCallback(
    (virtualIndex: number) => {
      const s = stateRef.current;
      if (s.moved > SLIDER_CONFIG.DRAG_THRESHOLD) return;
      if (virtualIndex === s.active) {
        onActivateRef.current(wrapIndex(virtualIndex, count));
      } else {
        goToVirtualIndex(virtualIndex);
      }
    },
    [count, goToVirtualIndex]
  );

  return {
    stageRef,
    mmThumbRef,
    visibleIndices,
    activeIndex,
    registerPanelRef,
    registerPanelImgRef,
    registerThumbRef,
    registerThumbImgRef,
    registerInfoLeftRef,
    registerInfoRightRef,
    handlePanelClick,
    goToVirtualIndex,
  };
}
