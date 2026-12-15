import { useEffect, useRef, type MutableRefObject } from 'react';
import { useReducedMotion } from '../../../lib/reducedMotion.js';

export interface HorizonGridProps {
  pointerRef: MutableRefObject<{ x: number; y: number }>;
  isVisible: boolean;
  isPaused?: boolean;
  containerRef?: MutableRefObject<HTMLDivElement | null>;
  className?: string;
}

const HORIZONTAL_LINES = 22;
const VERTICAL_STEPS = 24;
const HORIZON_RATIO = 0.42;
const HORIZON_Y_SHIFT = 0.04;
const VP_X_FOLLOW = 0.2;
const FLOW_SPEED = 0.5;
const MAX_DPR = 2;

export function HorizonGrid({
  pointerRef,
  isVisible,
  isPaused = false,
  containerRef: externalRef,
  className = '',
}: HorizonGridProps) {
  const internalRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = useReducedMotion();

  const stateRef = useRef({ isVisible, isPaused, reducedMotion });
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    stateRef.current = { isVisible, isPaused, reducedMotion };
    wakeRef.current?.();
  }, [isVisible, isPaused, reducedMotion]);

  const setContainerRefs = (el: HTMLDivElement | null) => {
    internalRef.current = el;
    if (externalRef) {
      externalRef.current = el;
    }
  };

  useEffect(() => {
    const container = internalRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let lastTime = 0;
    let simTime = 0;
    const smoothPtr = { x: 0, y: 0 };

    const draw = () => {
      if (width <= 0 || height <= 0) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const horizonY = height * HORIZON_RATIO + smoothPtr.y * height * HORIZON_Y_SHIFT;
      const vpX = width * 0.5 + smoothPtr.x * width * VP_X_FOLLOW;
      const floorH = Math.max(1, height - horizonY);

      // Vertical perspective lines radiating from vanishing point to bottom edge
      const vGrad = ctx.createLinearGradient(0, horizonY, 0, height);
      vGrad.addColorStop(0, 'rgba(230, 230, 230, 0)');
      vGrad.addColorStop(0.75, 'rgba(230, 230, 230, 0.34)');
      vGrad.addColorStop(1, 'rgba(230, 230, 230, 0.4)');

      ctx.strokeStyle = vGrad;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const spreadSpan = width * 3.6;
      const startX = width * 0.5 - spreadSpan * 0.5;
      for (let i = 0; i <= VERTICAL_STEPS; i++) {
        const bottomX = startX + (spreadSpan * i) / VERTICAL_STEPS;
        ctx.moveTo(vpX, horizonY);
        ctx.lineTo(bottomX, height);
      }
      ctx.stroke();

      // Horizontal perspective lines moving toward the camera
      const flow = stateRef.current.reducedMotion ? 0 : (simTime * FLOW_SPEED) % 1;
      for (let i = 0; i < HORIZONTAL_LINES; i++) {
        const z = (i + flow) / HORIZONTAL_LINES;
        const y = horizonY + floorH * Math.pow(z, 2.2);
        const alpha = z * 0.45;
        ctx.strokeStyle = `rgba(230, 230, 230, ${alpha.toFixed(4)})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Subtle bottom-left scrim fade so hero typography stays crisp
      const textScrim = ctx.createRadialGradient(
        width * 0.16,
        height * 0.88,
        0,
        width * 0.16,
        height * 0.88,
        Math.max(width, height) * 0.36
      );
      textScrim.addColorStop(0, 'rgba(13, 13, 13, 0.55)');
      textScrim.addColorStop(1, 'rgba(13, 13, 13, 0)');
      ctx.fillStyle = textScrim;
      ctx.fillRect(0, horizonY, width, floorH);
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      draw();
    };

    const tick = (now: number) => {
      rafId = 0;
      const { isVisible: vis, isPaused: paused, reducedMotion: rm } = stateRef.current;
      if (!vis || paused || document.hidden) {
        lastTime = 0;
        return;
      }

      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = now;

      if (!rm) {
        simTime += dt;
        const k = 1 - Math.exp(-dt * 5);
        const ptr = pointerRef.current;
        smoothPtr.x += (ptr.x - smoothPtr.x) * k;
        smoothPtr.y += (ptr.y - smoothPtr.y) * k;
      } else {
        smoothPtr.x = 0;
        smoothPtr.y = 0;
      }

      draw();

      if (!rm) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      const { isVisible: vis, isPaused: paused, reducedMotion: rm } = stateRef.current;
      if (!vis || paused || document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        lastTime = 0;
        return;
      }
      if (rm) {
        draw();
        return;
      }
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    wakeRef.current = wake;

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    const onVisibility = () => wake();
    document.addEventListener('visibilitychange', onVisibility);

    resize();
    wake();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      wakeRef.current = null;
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [pointerRef]);

  return (
    <div
      ref={setContainerRefs}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full pointer-events-none" />
    </div>
  );
}

export default HorizonGrid;
