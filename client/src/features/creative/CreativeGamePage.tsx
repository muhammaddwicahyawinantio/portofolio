import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createVectorDodgeEngine, type VectorDodgeState } from './vectorDodgeEngine.js';

function pad5(n: number) {
  return String(n).padStart(5, '0');
}

export default function CreativeGamePage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ReturnType<typeof createVectorDodgeEngine> | null>(null);
  const [hud, setHud] = useState<VectorDodgeState>({ status: 'READY', score: 0, highScore: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const engine = createVectorDodgeEngine(canvas, (nextState) => {
      setHud(nextState);
    });
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const showOverlay = hud.status !== 'ACTIVE';
  const overlayLabel =
    hud.status === 'GAME OVER'
      ? 'GAME OVER · PRESS SPACE TO RETRY'
      : hud.status === 'PAUSED'
        ? 'PAUSED · PRESS SPACE TO RESUME'
        : 'PRESS SPACE OR TAP START';

  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col justify-between p-gutter-md lg:p-gutter-lg">
      <header className="flex items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border border-line type-mono-sm uppercase text-ink hover:bg-ink hover:text-bg hover:border-ink transition-colors duration-150"
        >
          <span aria-hidden="true">←</span>
          <span>Portfolio</span>
        </Link>

        <span className="type-mono-sm uppercase text-gray-700">02 / VECTOR DODGE (2026)</span>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center py-gutter-md gap-4">
        <section
          aria-label="Vector Dodge Mini-Game"
          className="w-full max-w-3xl bg-surface border border-ink rounded overflow-hidden flex flex-col"
        >
          <div className="px-gutter-md py-3 border-b border-line flex items-center justify-between gap-4">
            <div className="flex items-center gap-gutter-md">
              <span className="type-mono-sm uppercase text-ink">SCORE {pad5(hud.score)}</span>
              <span className="type-mono-sm uppercase text-gray-700">
                HIGH {pad5(hud.highScore)}
              </span>
            </div>
            <span className="type-mono-sm uppercase text-gray-700">{hud.status}</span>
          </div>

          <div className="relative w-full aspect-[16/10] bg-bg flex items-center justify-center overflow-hidden">
            <canvas
              ref={canvasRef}
              width={768}
              height={480}
              aria-label="Vector Dodge 1-bit canvas"
              className="w-full h-full block"
            />

            {showOverlay && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-bg/60">
                <button
                  type="button"
                  onClick={() => engineRef.current?.startOrToggle()}
                  className="px-5 py-2.5 rounded-full bg-ink text-bg border border-ink hover:bg-surface hover:text-ink type-mono-sm uppercase tracking-wider transition-colors"
                >
                  {overlayLabel}
                </button>
              </div>
            )}
          </div>

          <div className="px-gutter-md py-3 border-t border-line bg-surface flex flex-wrap items-center justify-between gap-4">
            <span className="type-mono-sm uppercase text-gray-700">
              ← / → MOVE · SPACE START / PAUSE · R RESET
            </span>
            <span className="type-mono-sm uppercase text-gray-700">1-BIT CANVAS ENGINE</span>
          </div>
        </section>

        {/* Touch & Mobile Controls */}
        <div className="flex md:hidden items-center justify-center gap-3 w-full max-w-md">
          <button
            type="button"
            aria-label="Move left"
            onPointerDown={() => engineRef.current?.setMove('left', true)}
            onPointerUp={() => engineRef.current?.setMove('left', false)}
            onPointerLeave={() => engineRef.current?.setMove('left', false)}
            className="flex-1 py-3 rounded-full border border-ink bg-surface type-mono-sm uppercase active:bg-ink active:text-bg select-none"
          >
            ◀ Left
          </button>
          <button
            type="button"
            onClick={() => engineRef.current?.startOrToggle()}
            className="px-5 py-3 rounded-full bg-ink text-bg type-mono-sm uppercase select-none"
          >
            {hud.status === 'ACTIVE' ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            aria-label="Move right"
            onPointerDown={() => engineRef.current?.setMove('right', true)}
            onPointerUp={() => engineRef.current?.setMove('right', false)}
            onPointerLeave={() => engineRef.current?.setMove('right', false)}
            className="flex-1 py-3 rounded-full border border-ink bg-surface type-mono-sm uppercase active:bg-ink active:text-bg select-none"
          >
            Right ▶
          </button>
        </div>
      </main>

      <footer className="flex items-center justify-between gap-4">
        <span className="type-mono-sm uppercase text-gray-700">M. DWI CAHYA WINANTIO</span>
        <span className="type-mono-sm uppercase text-gray-700">60 FPS · ZERO ASSETS</span>
      </footer>
    </div>
  );
}
