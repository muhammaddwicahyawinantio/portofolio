import { useEffect, useRef, useState } from 'react';
import { Alignment, Fit, Layout, Rive } from '@rive-app/webgl2';
import { RotateCcw } from 'lucide-react';
import {
  formatMegabytes,
  loadRiveBufferWithProgress,
  type RiveDownloadProgress,
} from '../lib/riveAssetCache.js';
import { ensureRiveRuntimeConfigured, preloadRiveWasm } from '../lib/riveRuntime.js';
import { resolveApiUrl } from '../../../lib/absolutize.js';

export interface RiveGamePlayerProps {
  title: string;
  bundleUrl: string;
  thumbnailUrl: string;
  artboard?: string;
  stateMachine?: string;
}

type LoadPhase = 'downloading' | 'initializing' | 'ready' | 'unsupported' | 'error';

function supportsWebGL2(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const probe = document.createElement('canvas');
    return Boolean(probe.getContext('webgl2'));
  } catch {
    return false;
  }
}

export function RiveGamePlayer({
  title,
  bundleUrl,
  thumbnailUrl,
  artboard,
  stateMachine,
}: RiveGamePlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const riveRef = useRef<Rive | null>(null);

  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<LoadPhase>('downloading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState<RiveDownloadProgress>({
    loadedBytes: 0,
    totalBytes: null,
    percent: 0,
    fromCache: false,
  });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    let cancelled = false;
    let resizeRaf = 0;
    const controller = new AbortController();

    setPhase('downloading');
    setErrorMessage(null);
    setProgress({ loadedBytes: 0, totalBytes: null, percent: 0, fromCache: false });

    ensureRiveRuntimeConfigured();
    const canUseWebGL2 = supportsWebGL2();

    const syncSurface = () => {
      if (cancelled || !riveRef.current) return;
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        try {
          riveRef.current?.resizeDrawingSurfaceToCanvas();
        } catch {
          // Ignore transient resize errors before GL surface settles
        }
      });
    };

    const ro = new ResizeObserver(syncSurface);
    ro.observe(container);

    const onFullscreenChange = () => syncSurface();
    const onVisibilityChange = () => {
      const instance = riveRef.current;
      if (!instance) return;
      if (document.hidden) {
        instance.pause();
      } else {
        instance.play();
        syncSurface();
      }
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('resize', syncSurface);

    void (async () => {
      try {
        const bufferPromise = loadRiveBufferWithProgress(bundleUrl, {
          signal: controller.signal,
          onProgress: (snap) => {
            if (!cancelled) {
              setProgress(snap);
            }
          },
        });

        const wasmPromise = canUseWebGL2 ? preloadRiveWasm() : Promise.resolve();
        const [buffer] = await Promise.all([bufferPromise, wasmPromise]);

        if (cancelled) return;

        if (!canUseWebGL2) {
          setPhase('unsupported');
          return;
        }

        setPhase('initializing');

        const instance = new Rive({
          buffer,
          canvas,
          ...(artboard ? { artboard } : {}),
          ...(stateMachine ? { stateMachine } : {}),
          autoplay: true,
          autoBind: true,
          shouldDisableRiveListeners: false,
          layout: new Layout({
            fit: Fit.Contain,
            alignment: Alignment.Center,
          }),
          onLoad: () => {
            if (cancelled) return;
            try {
              instance.resizeDrawingSurfaceToCanvas();
              if (!stateMachine && instance.stateMachineNames.length > 0) {
                instance.play(instance.stateMachineNames[0]);
              }
            } catch {
              // Ignore optional fallback playback call
            }
            setPhase('ready');
          },
          onLoadError: () => {
            if (cancelled) return;
            setErrorMessage('Failed to initialize game engine.');
            setPhase('error');
          },
        });

        riveRef.current = instance;
      } catch (err) {
        if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        setErrorMessage(err instanceof Error ? err.message : 'Failed to load game asset.');
        setPhase('error');
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', syncSurface);
      if (riveRef.current) {
        try {
          riveRef.current.cleanup();
        } catch {
          // Ignore cleanup errors on aborted context
        }
        riveRef.current = null;
      }
    };
  }, [bundleUrl, artboard, stateMachine, attempt]);

  const isLoading = phase === 'downloading' || phase === 'initializing';
  const sizeReadout =
    progress.loadedBytes > 0
      ? progress.totalBytes
        ? `${formatMegabytes(progress.loadedBytes)} / ${formatMegabytes(progress.totalBytes)}`
        : formatMegabytes(progress.loadedBytes)
      : '';

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      aria-label={`${title} interactive game`}
      onPointerDown={() => {
        containerRef.current?.focus({ preventScroll: true });
      }}
      onKeyDown={(e) => {
        if (
          e.key === ' ' ||
          e.key === 'ArrowUp' ||
          e.key === 'ArrowDown' ||
          e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight'
        ) {
          e.preventDefault();
        }
      }}
      className="relative w-full h-full bg-[#0A0A0A] flex items-center justify-center overflow-hidden outline-none select-none"
    >
      <canvas
        ref={canvasRef}
        aria-label={`${title} WebGL2 canvas`}
        className="w-full h-full block touch-none"
      />

      {isLoading && (
        <div
          data-testid="engine-loading-overlay"
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-[#0A0A0A] p-6 text-center"
        >
          <img
            src={resolveApiUrl(thumbnailUrl)}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
          />
          <div className="relative z-10 w-full max-w-md flex flex-col items-center gap-3 p-6 rounded-[12px] border border-[#262626] bg-[#141414]">
            <span className="type-mono-sm uppercase text-[#FAFAFA] tracking-wider">
              {phase === 'downloading'
                ? `DOWNLOADING ASSET... ${progress.percent}%`
                : 'INITIALIZING GAME ENGINE...'}
            </span>

            <div
              role="progressbar"
              aria-label={`Loading ${title} asset`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={phase === 'initializing' ? 100 : progress.percent}
              className="w-full h-2 rounded-full bg-[#262626] overflow-hidden"
            >
              <div
                className="h-full bg-[#FAFAFA] transition-transform duration-150 ease-out origin-left"
                style={{
                  transform: `scaleX(${Math.max(0.04, (phase === 'initializing' ? 100 : progress.percent) / 100)})`,
                }}
              />
            </div>

            <span className="type-mono-sm uppercase text-[#8A8A8A] tabular-nums">
              {sizeReadout || 'PREPARING STREAM...'}
            </span>
          </div>
        </div>
      )}

      {phase === 'unsupported' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#0A0A0A] p-6 text-center">
          <img
            src={thumbnailUrl}
            alt={title}
            className="w-full max-w-md aspect-video object-cover rounded-[10px] border border-[#262626]"
          />
          <span className="type-mono-sm uppercase text-[#FAFAFA]">
            WEBGL2 READY — OPEN IN A WEBGL2-CAPABLE BROWSER TO PLAY {title}
          </span>
        </div>
      )}

      {phase === 'error' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-[#0A0A0A] p-6 text-center">
          <span className="type-mono-sm uppercase text-[#FAFAFA]">
            {errorMessage || 'FAILED TO LOAD GAME ASSET'}
          </span>
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#FAFAFA] bg-[#FAFAFA] text-[#0A0A0A] hover:bg-[#141414] hover:text-[#FAFAFA] type-mono-sm uppercase transition-colors"
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>Retry Download</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default RiveGamePlayer;
