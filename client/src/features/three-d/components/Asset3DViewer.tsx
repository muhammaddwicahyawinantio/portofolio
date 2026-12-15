import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useReducedMotion } from '../../../lib/reducedMotion.js';

function canCreateWebGLContext(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of materials) {
        const record = mat as unknown as Record<string, unknown>;
        for (const value of Object.values(record)) {
          if (value && typeof value === 'object' && 'isTexture' in value) {
            (value as THREE.Texture).dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}

function createPlaceholderGroup(variantIndex: number): THREE.Group {
  const group = new THREE.Group();
  const mode = variantIndex % 3;

  const solidMat = new THREE.MeshStandardMaterial({
    color: '#dcdcdc',
    roughness: 0.35,
    metalness: 0.25,
  });
  const wireMat = new THREE.MeshBasicMaterial({
    color: '#0a0a0a',
    wireframe: true,
    transparent: true,
    opacity: 0.22,
  });

  let geo: THREE.BufferGeometry;
  if (mode === 0) {
    geo = new THREE.TorusKnotGeometry(0.68, 0.22, 120, 24);
  } else if (mode === 1) {
    geo = new THREE.IcosahedronGeometry(0.95, 1);
  } else {
    geo = new THREE.BoxGeometry(1.25, 1.25, 1.25, 3, 3, 3);
  }

  const solid = new THREE.Mesh(geo, solidMat);
  const wire = new THREE.Mesh(geo.clone(), wireMat);
  wire.scale.setScalar(1.015);
  group.add(solid, wire);
  return group;
}

export interface Asset3DViewerProps {
  title: string;
  glbUrl: string | null;
  posterUrl?: string | null;
  variantIndex?: number;
  interactive?: boolean;
  active?: boolean;
  className?: string;
}

export function Asset3DViewer({
  title,
  glbUrl,
  posterUrl,
  variantIndex = 0,
  interactive = false,
  active = true,
  className = '',
}: Asset3DViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const [hasWebGL] = useState(() => canCreateWebGLContext());
  const [isVisible, setIsVisible] = useState(interactive);
  const [loadedGlbUrl, setLoadedGlbUrl] = useState<string | null>(null);
  const [errorGlbUrl, setErrorGlbUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);

  const loadState: 'loading' | 'ready' | 'error' = !glbUrl
    ? 'ready'
    : errorGlbUrl === glbUrl
      ? 'error'
      : loadedGlbUrl === glbUrl
        ? 'ready'
        : 'loading';

  useEffect(() => {
    const el = containerRef.current;
    if (!el || interactive || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsVisible(entry.isIntersecting);
        }
      },
      { rootMargin: '80px', threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [interactive]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !hasWebGL || !active || !isVisible) {
      return undefined;
    }

    let disposed = false;
    let rafId = 0;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = interactive ? 'none' : 'pan-y';
    renderer.domElement.setAttribute('aria-label', `${title} 3D interactive preview`);

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.6, 3.6);

    const keyLight = new THREE.DirectionalLight('#ffffff', 1.4);
    keyLight.position.set(3, 4, 4);
    const fillLight = new THREE.DirectionalLight('#e5e5e5', 0.6);
    fillLight.position.set(-3, -1, -2);
    const ambient = new THREE.AmbientLight('#ffffff', 0.45);
    scene.add(keyLight, fillLight, ambient);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = interactive;
    controls.minDistance = 1.6;
    controls.maxDistance = 7.5;
    controls.autoRotate = !reducedMotion;
    controls.autoRotateSpeed = 1.1;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };

    let modelGroup: THREE.Object3D | null = null;
    let dracoLoader: DRACOLoader | null = null;

    if (!glbUrl) {
      modelGroup = createPlaceholderGroup(variantIndex);
      scene.add(modelGroup);
    } else {
      dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath('/draco/');
      const loader = new GLTFLoader();
      loader.setDRACOLoader(dracoLoader);

      loader.load(
        glbUrl,
        (gltf) => {
          if (disposed) {
            disposeObject3D(gltf.scene);
            return;
          }
          const root = gltf.scene;
          const box = new THREE.Box3().setFromObject(root);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z, 0.001);
          const targetScale = 2.1 / maxDim;

          root.scale.setScalar(targetScale);
          root.position.sub(center.multiplyScalar(targetScale));

          modelGroup = root;
          scene.add(root);
          setLoadedGlbUrl(glbUrl);
        },
        (evt) => {
          if (disposed) return;
          if (evt.total > 0) {
            setProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
          }
        },
        () => {
          if (disposed) return;
          setErrorGlbUrl(glbUrl);
        }
      );
    }

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            const rect = entries[0]?.contentRect;
            if (!rect || rect.width <= 0 || rect.height <= 0) return;
            camera.aspect = rect.width / rect.height;
            camera.updateProjectionMatrix();
            renderer.setSize(rect.width, rect.height);
          })
        : null;
    resizeObserver?.observe(container);

    const animate = () => {
      if (disposed) return;
      if (document.hidden) {
        rafId = 0;
        return;
      }
      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    const handleVisibilityChange = () => {
      if (disposed) return;
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        rafId = requestAnimationFrame(animate);
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    const handleContextRestored = () => {
      if (!disposed && !document.hidden && !rafId) {
        rafId = requestAnimationFrame(animate);
      }
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (!document.hidden) {
      rafId = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      resizeObserver?.disconnect();
      controls.dispose();
      dracoLoader?.dispose();
      if (modelGroup) {
        scene.remove(modelGroup);
        disposeObject3D(modelGroup);
      }
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [active, glbUrl, hasWebGL, interactive, isVisible, reducedMotion, title, variantIndex]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full bg-bg select-none overflow-hidden ${className}`}
    >
      {!hasWebGL && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center gap-2">
          {posterUrl ? (
            <img
              src={posterUrl}
              alt={title}
              className="w-full h-full object-cover grayscale"
            />
          ) : (
            <>
              <div className="w-12 h-12 border border-ink/30 rotate-45 mb-2" aria-hidden="true" />
              <span className="type-mono-sm uppercase text-gray-700">
                WEBGL FALLBACK · {title}
              </span>
            </>
          )}
        </div>
      )}

      {hasWebGL && !isVisible && posterUrl && (
        <img src={posterUrl} alt={title} className="w-full h-full object-cover" />
      )}

      {hasWebGL && glbUrl && loadState === 'loading' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-bg/80">
          <div className="w-24 h-1 bg-line overflow-hidden rounded-full">
            <div
              className="h-full bg-ink transition-[width] duration-150"
              style={{ width: `${progress || 30}%` }}
            />
          </div>
          <span className="type-mono-sm uppercase text-gray-700 tabular-nums">
            LOADING GLB {progress > 0 ? `${progress}%` : '...'}
          </span>
        </div>
      )}

      {hasWebGL && loadState === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 p-4 text-center bg-bg">
          <span className="type-mono-sm uppercase text-ink">FAILED TO LOAD .GLB</span>
          <span className="text-xs text-gray-700">File may be corrupted or unreachable.</span>
        </div>
      )}

      {!glbUrl && (
        <span className="pointer-events-none absolute bottom-2.5 left-3 px-2 py-0.5 rounded bg-surface/90 border border-line type-mono-sm text-[10px] uppercase tracking-wider text-gray-700">
          PLACEHOLDER · UPLOAD .GLB DI ADMIN
        </span>
      )}
    </div>
  );
}
