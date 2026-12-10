import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type * as THREE from 'three';
import { useReducedMotion } from '../../lib/reducedMotion.js';

function detectWebGL() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

interface MonochromeSculptProps {
  quality: string;
  wireframe: boolean;
  reducedMotion: boolean;
  onFpsSample: (fps: number) => void;
}

function MonochromeSculpt({ quality, wireframe, reducedMotion, onFpsSample }: MonochromeSculptProps) {
  const meshRef = useRef<THREE.Mesh | null>(null);
  const frameCounter = useRef({ frames: 0, last: 0 });

  useFrame((_state, delta) => {
    if (meshRef.current && !reducedMotion) {
      meshRef.current.rotation.y += delta * 0.25;
      meshRef.current.rotation.x += delta * 0.08;
    }

    frameCounter.current.frames += 1;
    const now = performance.now();
    if (!frameCounter.current.last) {
      frameCounter.current.last = now;
      return;
    }
    if (now - frameCounter.current.last >= 800) {
      const fps = Math.round(
        (frameCounter.current.frames * 1000) / (now - frameCounter.current.last)
      );
      onFpsSample(Math.min(60, fps));
      frameCounter.current.frames = 0;
      frameCounter.current.last = now;
    }
  });

  const tubularSegments = quality === 'high' ? 180 : 72;
  const radialSegments = quality === 'high' ? 32 : 16;

  return (
    <mesh ref={meshRef} castShadow receiveShadow>
      <torusKnotGeometry args={[1.05, 0.34, tubularSegments, radialSegments, 2, 3]} />
      <meshStandardMaterial
        color="#E8E8E8"
        roughness={0.28}
        metalness={0.18}
        wireframe={wireframe}
      />
    </mesh>
  );
}

export default function Creative3DPage() {
  const [quality, setQuality] = useState('high');
  const [wireframe, setWireframe] = useState(false);
  const [fps, setFps] = useState(60);
  const [hasWebGL] = useState(() => detectWebGL());
  const reducedMotion = useReducedMotion();

  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col justify-between p-gutter-md lg:p-gutter-lg">
      {/* Top Corner HUD */}
      <header className="flex flex-wrap items-center justify-between gap-4 z-20">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border border-line type-mono-sm uppercase text-ink hover:bg-ink hover:text-bg hover:border-ink transition-colors duration-150"
        >
          <span aria-hidden="true">←</span>
          <span>Portfolio</span>
        </Link>

        <div className="flex items-center gap-3">
          <span className="type-mono-sm uppercase text-gray-700">FPS {fps}</span>

          <button
            type="button"
            aria-pressed={wireframe}
            onClick={() => setWireframe((w) => !w)}
            className={`px-3 py-1 rounded-full border type-mono-sm uppercase transition-colors duration-150 ${
              wireframe
                ? 'bg-ink text-bg border-ink'
                : 'bg-surface text-ink border-line hover:border-ink'
            }`}
          >
            WIRE
          </button>

          <div
            role="group"
            aria-label="Render quality"
            className="inline-flex items-center border border-line rounded-full bg-surface p-0.5"
          >
            <button
              type="button"
              aria-pressed={quality === 'low'}
              onClick={() => setQuality('low')}
              className={`px-3 py-1 rounded-full type-mono-sm uppercase transition-colors ${
                quality === 'low' ? 'bg-ink text-bg' : 'text-gray-700 hover:text-ink'
              }`}
            >
              LOW
            </button>
            <button
              type="button"
              aria-pressed={quality === 'high'}
              onClick={() => setQuality('high')}
              className={`px-3 py-1 rounded-full type-mono-sm uppercase transition-colors ${
                quality === 'high' ? 'bg-ink text-bg' : 'text-gray-700 hover:text-ink'
              }`}
            >
              HIGH
            </button>
          </div>
        </div>
      </header>

      {/* Centerpiece 3D Canvas or Static Fallback */}
      <main className="flex-1 flex items-center justify-center py-gutter-md">
        {hasWebGL ? (
          <div className="w-full h-[68vh] min-h-[360px] max-w-5xl">
            <Canvas
              dpr={quality === 'high' ? [1, 2] : [1, 1]}
              camera={{ position: [0, 0, 4.4], fov: 38 }}
              gl={{ antialias: quality === 'high', alpha: true }}
            >
              <ambientLight intensity={0.9} />
              <directionalLight position={[5, 6, 5]} intensity={1.4} />
              <directionalLight position={[-5, -4, -3]} intensity={0.5} />
              <MonochromeSculpt
                quality={quality}
                wireframe={wireframe}
                reducedMotion={reducedMotion}
                onFpsSample={setFps}
              />
              <OrbitControls
                enablePan={false}
                enableDamping
                dampingFactor={0.06}
                minDistance={2.6}
                maxDistance={7}
              />
            </Canvas>
          </div>
        ) : (
          <div
            role="status"
            className="max-w-md bg-surface border border-line rounded p-gutter-lg text-center flex flex-col items-center gap-3"
          >
            <span className="type-mono-sm uppercase text-gray-700">WEBGL FALLBACK</span>
            <h1 className="type-headline-md text-ink">Sculpt Study</h1>
            <p className="text-sm text-gray-700">
              WebGL is unavailable in this browser environment. Open on a WebGL-capable device to
              interact with the real-time Three.js monochrome sculpture.
            </p>
          </div>
        )}
      </main>

      {/* Bottom Corner HUD */}
      <footer className="flex items-center justify-between gap-4 z-20">
        <div className="flex items-center gap-4">
          <span className="type-mono-sm uppercase text-ink">DRAG TO ROTATE</span>
          <span className="hidden sm:inline type-mono-sm uppercase text-gray-700">
            01 / SCULPT STUDY (2026)
          </span>
        </div>
        <span className="type-mono-sm uppercase text-gray-700">THREE.JS · WEBGL2</span>
      </footer>
    </div>
  );
}
