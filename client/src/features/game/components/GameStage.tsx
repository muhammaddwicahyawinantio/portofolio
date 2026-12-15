import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, RotateCcw, X } from 'lucide-react';
import { useChromeVisibility } from '../../../app/chromeContext.js';
import { setSmoothScrollPaused } from '../../../lib/useLenis.js';
import type { GameDefinition } from '../types.js';

const SniperScope = lazy(() => import('../../../components/ui/sniper-scope.jsx'));
const RiveGamePlayer = lazy(() => import('./RiveGamePlayer.jsx'));

export interface GameStageProps {
  game: GameDefinition;
  onExit: () => void;
}

type FullscreenCapableElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type FullscreenCapableDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

function getNativeFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as FullscreenCapableDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

export function GameStage({ game, onExit }: GameStageProps) {
  const stageRef = useRef<HTMLElement | null>(null);
  const [runKey, setRunKey] = useState(0);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isCssFullscreen, setIsCssFullscreen] = useState(false);
  const { setChromeVisible } = useChromeVisibility();

  const isFullscreen = isNativeFullscreen || isCssFullscreen;

  useEffect(() => {
    setChromeVisible(!isFullscreen);
    setSmoothScrollPaused(isFullscreen);
    if (isCssFullscreen && typeof document !== 'undefined') {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
    return undefined;
  }, [isFullscreen, isCssFullscreen, setChromeVisible]);

  useEffect(() => {
    return () => {
      setChromeVisible(true);
      setSmoothScrollPaused(false);
    };
  }, [setChromeVisible]);

  useEffect(() => {
    const syncFullscreen = () => {
      const activeEl = getNativeFullscreenElement();
      setIsNativeFullscreen(Boolean(activeEl && activeEl === stageRef.current));
    };

    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  const exitFullscreenIfActive = useCallback(async () => {
    if (isCssFullscreen) {
      setIsCssFullscreen(false);
    }
    const doc = document as FullscreenCapableDocument;
    if (getNativeFullscreenElement()) {
      try {
        if (typeof doc.exitFullscreen === 'function') {
          await doc.exitFullscreen();
        } else if (typeof doc.webkitExitFullscreen === 'function') {
          await doc.webkitExitFullscreen();
        }
      } catch {
        // Ignore exit errors
      }
    }
  }, [isCssFullscreen]);

  const toggleFullscreen = useCallback(async () => {
    const el = stageRef.current as FullscreenCapableElement | null;
    if (!el) return;

    if (isFullscreen) {
      await exitFullscreenIfActive();
      return;
    }

    try {
      if (typeof el.requestFullscreen === 'function') {
        await el.requestFullscreen();
        return;
      }
      if (typeof el.webkitRequestFullscreen === 'function') {
        await el.webkitRequestFullscreen();
        return;
      }
    } catch {
      // Fall back to CSS viewport fullscreen when native Fullscreen API is blocked/unsupported
    }

    setIsCssFullscreen(true);
  }, [exitFullscreenIfActive, isFullscreen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isCssFullscreen) {
        setIsCssFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCssFullscreen]);

  const handleExit = useCallback(() => {
    void exitFullscreenIfActive();
    onExit();
  }, [exitFullscreenIfActive, onExit]);

  const handleReload = useCallback(() => {
    setRunKey((k) => k + 1);
  }, []);

  const runtimeLabel = game.runtime === 'webgl2-engine' ? 'WEBGL2 ENGINE' : 'CANVAS 2D';

  return (
    <section
      ref={stageRef}
      aria-label={`${game.title} stage`}
      data-fullscreen={isFullscreen ? 'true' : 'false'}
      className={
        isCssFullscreen
          ? 'fixed inset-0 z-[9999] w-screen h-[100dvh] bg-[#0A0A0A] flex flex-col overflow-hidden'
          : 'w-full rounded-[14px] border border-ink bg-surface overflow-hidden flex flex-col'
      }
    >
      {/* Top Toolbar (compact when not fullscreen; floating quick controls in fullscreen) */}
      {!isFullscreen ? (
        <div className="px-4 sm:px-6 py-3.5 border-b border-line flex flex-wrap items-center justify-between gap-3 bg-surface">
          <div className="flex flex-wrap items-center gap-3">
            <span className="type-mono-sm uppercase text-ink font-medium">{game.title}</span>
            <span className="px-2.5 py-0.5 rounded-full border border-line bg-bg type-mono-sm uppercase text-gray-700">
              {runtimeLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label="Enter fullscreen"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-ink bg-ink text-bg hover:bg-surface hover:text-ink type-mono-sm uppercase transition-colors"
            >
              <Maximize2 size={13} aria-hidden="true" />
              <span>Fullscreen</span>
            </button>

            <button
              type="button"
              onClick={handleReload}
              aria-label="Restart game"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-line bg-bg text-ink hover:border-ink type-mono-sm uppercase transition-colors"
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              onClick={handleExit}
              aria-label="Exit game"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-line bg-bg text-ink hover:bg-ink hover:text-bg hover:border-ink type-mono-sm uppercase transition-colors"
            >
              <X size={13} aria-hidden="true" />
              <span>Exit</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="absolute top-[max(12px,env(safe-area-inset-top))] right-3 z-30 flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Exit fullscreen"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#4A4A4A] bg-[#0A0A0A] text-[#FAFAFA] hover:bg-[#FAFAFA] hover:text-[#0A0A0A] type-mono-sm uppercase transition-colors"
          >
            <Minimize2 size={13} aria-hidden="true" />
            <span>Exit Fullscreen</span>
          </button>
          <button
            type="button"
            onClick={handleExit}
            aria-label="Exit game"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#4A4A4A] bg-[#0A0A0A] text-[#FAFAFA] hover:bg-[#FAFAFA] hover:text-[#0A0A0A] type-mono-sm uppercase transition-colors"
          >
            <X size={13} aria-hidden="true" />
            <span>Exit</span>
          </button>
        </div>
      )}

      {/* Active Game Viewport */}
      <div
        className={
          isFullscreen
            ? 'relative flex-1 w-full h-full bg-[#0A0A0A] overflow-hidden'
            : 'relative w-full aspect-video max-h-[76vh] bg-[#0A0A0A] overflow-hidden'
        }
      >
        <Suspense
          fallback={
            <div className="absolute inset-0 flex items-center justify-center bg-[#0A0A0A]">
              <span className="type-mono-sm uppercase text-[#FAFAFA]">LOADING GAME MODULE...</span>
            </div>
          }
        >
          {game.runtime === 'sniper-canvas' ? (
            <SniperScope
              key={`${game.id}:${runKey}`}
              homeHref="/"
              onHome={handleExit}
              className="h-full w-full"
            />
          ) : (
            <RiveGamePlayer
              key={`${game.id}:${runKey}`}
              title={game.title}
              bundleUrl={game.bundleUrl || ''}
              thumbnailUrl={game.thumbnailUrl}
              artboard={game.artboard}
              stateMachine={game.stateMachine}
            />
          )}
        </Suspense>
      </div>

      {!isFullscreen && (
        <div className="px-4 sm:px-6 py-3 border-t border-line bg-surface flex flex-wrap items-center justify-between gap-3">
          <span className="type-mono-sm uppercase text-gray-700">{game.controlsHint}</span>
          <span className="type-mono-sm uppercase text-gray-700">ESC TO EXIT FULLSCREEN</span>
        </div>
      )}
    </section>
  );
}
