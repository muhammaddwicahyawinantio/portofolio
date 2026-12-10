import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { gsap } from '../../../lib/gsap.js';
import { BREAKPOINTS, MACBOOK_INTRO } from '../../../constants/motion.js';

const W = 3.56;
const D = 2.48;
const T = 0.08;
const B = 0.012;
const TOP = T + 2 * B;
const LH = 2.48;
const SW = 3.45;
const SH = 2.23;

const PX = 780;
const DW = 3.56;
const DD = 2.48;

const V_FOV_DEG = 35;
const V_FOV_RAD = THREE.MathUtils.degToRad(V_FOV_DEG);
const DIR_A = new THREE.Vector3(0.18, 0.8, 0.58).normalize();
const C0 = new THREE.Vector3(0, 0.8, 0);
const TA = new THREE.Vector3(0, 0.5, 0);

function ss(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function roundRectPath(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function createRoundedShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function createRoundedBoxGeometry(
  w: number,
  h: number,
  d: number,
  r: number,
  bevel: number,
  flat: boolean
): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(createRoundedShape(w, h, r), {
    depth: d,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 12,
  });
  g.translate(0, 0, -d / 2);
  if (flat) g.rotateX(-Math.PI / 2);
  return g;
}

/**
 * Draws the clean white 16:10 MacBook screen with camera notch.
 */
function drawWhiteScreen(canvas: HTMLCanvasElement, texture: THREE.CanvasTexture) {
  const c = canvas.getContext('2d');
  if (!c) return;

  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, 2400, 1551);
  c.setTransform(1.5, 0, 0, 1.5, 0, 0);
  c.save();
  roundRectPath(c, 0, 0, 1600, 1034, 16);
  c.clip();

  // Clean pure white MacBook screen
  c.fillStyle = '#FFFFFF';
  c.fillRect(0, 0, 1600, 1034);

  // Camera notch + lens dot
  c.fillStyle = '#000000';
  c.beginPath();
  c.moveTo(680, 0);
  c.lineTo(680, 20);
  c.quadraticCurveTo(680, 38, 698, 38);
  c.lineTo(902, 38);
  c.quadraticCurveTo(920, 38, 920, 20);
  c.lineTo(920, 0);
  c.fill();
  c.fillStyle = '#16171a';
  c.beginPath();
  c.arc(800, 16, 6, 0, Math.PI * 2);
  c.fill();

  c.restore();
  texture.needsUpdate = true;
}

const K = (s: string): Array<[string, number]> => s.split(' ').map((k) => [k, 1]);
const KEY_ROWS: Array<Array<[string, number]>> = [
  K('esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 ●'),
  K('` 1 2 3 4 5 6 7 8 9 0 - = ⌫'),
  K('tab Q W E R T Y U I O P [ ] \\'),
  [['caps', 1.5], ...K("A S D F G H J K L ; '"), ['return', 1.5]],
  [['shift', 2], ...K('Z X C V B N M , . /'), ['shift', 2]],
  [
    ['fn', 1],
    ['ctrl', 1],
    ['opt', 1],
    ['cmd', 1.5],
    ['', 4],
    ['cmd', 1.5],
    ['opt', 1],
    ['◂', 1],
    ['▴▾', 1],
    ['▸', 1],
  ],
];

const X_DECK = (x: number) => (x + DW / 2) * PX;
const Z_DECK = (z: number) => (z + DD / 2) * PX;

function drawDeckCanvas(canvas: HTMLCanvasElement, texture: THREE.CanvasTexture, isMobile: boolean) {
  const c = canvas.getContext('2d');
  if (!c) return;
  const w = canvas.width;
  const h = canvas.height;
  c.clearRect(0, 0, w, h);
  c.save();
  roundRectPath(c, 0, 0, w, h, 0.12 * PX);
  c.clip();

  c.fillStyle = '#2a2a2c';
  c.fillRect(0, 0, w, h);

  // Subtle anodized grain (reduced count on mobile)
  const grainCount = isMobile ? 12000 : 45000;
  for (let i = 0; i < grainCount; i++) {
    c.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`;
    c.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }

  const kw = 2.96;
  const kx0 = -kw / 2;
  const kz0 = -1.04;
  const u = kw / 14;
  const uh = 0.165;
  const gap = 0.014;
  const hs = [0.62, 1, 1, 1, 1, 1];
  const kh = 5.62 * uh + 5 * gap;

  c.fillStyle = '#07070a';
  roundRectPath(c, X_DECK(kx0) - 14, Z_DECK(kz0) - 14, kw * PX + 28, kh * PX + 28, 12);
  c.fill();

  let y = kz0;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  KEY_ROWS.forEach((row, i) => {
    let x = kx0;
    const hh = hs[i] * uh;
    row.forEach(([k, wd]) => {
      const px = X_DECK(x);
      const py = Z_DECK(y);
      const kwid = (wd * u - gap) * PX;
      const kht = hh * PX;
      c.fillStyle = '#131416';
      roundRectPath(c, px, py, kwid, kht, 10);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.08)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(px + 10, py + 1);
      c.lineTo(px + kwid - 10, py + 1);
      c.stroke();
      c.fillStyle = '#a3a6ad';
      c.font = `500 ${k.length > 2 ? 22 : i ? 36 : 20}px "Inter", sans-serif`;
      c.fillText(k, px + kwid / 2, py + kht / 2 + 1);
      x += wd * u;
    });
    y += hh + gap;
  });

  // Flanking speaker grilles
  c.fillStyle = '#050506';
  const rStep = isMobile ? 2 : 1;
  [-1, 1].forEach((sd) => {
    for (let r = 0; r < 46; r += rStep) {
      for (let q = 0; q < 6; q++) {
        c.beginPath();
        c.arc(X_DECK(sd * (1.58 + q * 0.028)), Z_DECK(-1.02 + r * 0.02), 2.6, 0, Math.PI * 2);
        c.fill();
      }
    }
  });

  // Force Touch Trackpad
  const tw = 1.62;
  const th = 1.0;
  roundRectPath(c, X_DECK(-tw / 2), Z_DECK(0.06), tw * PX, th * PX, 18);
  c.fillStyle = 'rgba(255,255,255,0.025)';
  c.fill();
  c.strokeStyle = '#3b3c40';
  c.lineWidth = 3;
  c.stroke();

  c.restore();
  texture.needsUpdate = true;
}

interface MacBookRigProps {
  scrollProgressRef: MutableRefObject<number>;
  pointerRef: MutableRefObject<{ x: number; y: number }>;
  vignetteRef?: MutableRefObject<HTMLDivElement | null>;
  onDampedProgress?: (progress: number) => void;
  isMobile: boolean;
}

function MacBookRig({
  scrollProgressRef,
  pointerRef,
  vignetteRef,
  onDampedProgress,
  isMobile,
}: MacBookRigProps) {
  const { camera, gl, size } = useThree();
  const lapRef = useRef<THREE.Group | null>(null);
  const lidRef = useRef<THREE.Group | null>(null);
  const screenRef = useRef<THREE.Mesh | null>(null);

  const lidStateRef = useRef({ a: MACBOOK_INTRO.lidClosedAngle });
  const progRef = useRef(0);
  const smoothMouseRef = useRef({ x: 0, y: 0 });

  // Reusable scratch vectors (zero per-frame allocations inside useFrame)
  const scWorldRef = useRef(new THREE.Vector3(0, 1.3, -1.0));
  const snWorldRef = useRef(new THREE.Vector3(0, 0.2, 0.98));
  const lookTargetRef = useRef(new THREE.Vector3());
  const camPointRef = useRef(new THREE.Vector3());
  const curveRef = useRef<THREE.CatmullRomCurve3 | null>(null);

  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);

  // Procedural textures
  const textures = useMemo(() => {
    const groundC = document.createElement('canvas');
    groundC.width = 512;
    groundC.height = 512;
    const gx = groundC.getContext('2d')!;
    const gd = gx.createImageData(512, 512);
    let seed = 4219;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < gd.data.length; i += 4) {
      const v = 105 + nextRand() * 28;
      gd.data[i] = gd.data[i + 1] = gd.data[i + 2] = v;
      gd.data[i + 3] = 255;
    }
    gx.putImageData(gd, 0, 0);
    const groundTex = new THREE.CanvasTexture(groundC);
    groundTex.colorSpace = THREE.SRGBColorSpace;
    groundTex.anisotropy = maxAniso;
    groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;
    groundTex.repeat.set(7, 7);

    const shadowC = document.createElement('canvas');
    shadowC.width = 256;
    shadowC.height = 256;
    const sx = shadowC.getContext('2d')!;
    const sg = sx.createRadialGradient(128, 128, 20, 128, 128, 128);
    sg.addColorStop(0, 'rgba(0,0,0,0.8)');
    sg.addColorStop(0.55, 'rgba(0,0,0,0.35)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    sx.fillStyle = sg;
    sx.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(shadowC);

    const scrC = document.createElement('canvas');
    scrC.width = 2400;
    scrC.height = 1551;
    const scrTex = new THREE.CanvasTexture(scrC);
    scrTex.colorSpace = THREE.SRGBColorSpace;
    scrTex.anisotropy = maxAniso;

    const deckC = document.createElement('canvas');
    deckC.width = Math.round(DW * PX);
    deckC.height = Math.round(DD * PX);
    const deckTex = new THREE.CanvasTexture(deckC);
    deckTex.colorSpace = THREE.SRGBColorSpace;
    deckTex.anisotropy = maxAniso;

    return { groundTex, shadowTex, scrC, scrTex, deckC, deckTex };
  }, [maxAniso]);

  // Geometries & Materials
  const assets = useMemo(() => {
    const aluMat = new THREE.MeshStandardMaterial({
      color: 0x2a2a2c,
      metalness: 0.92,
      roughness: 0.46,
    });
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      map: textures.groundTex,
      roughness: 0.9,
    });
    const deckMat = new THREE.MeshStandardMaterial({
      map: textures.deckTex,
      roughness: 0.5,
      metalness: 0.55,
      alphaTest: 0.5,
    });
    const bezelMat = new THREE.MeshBasicMaterial({ color: 0x030303 });
    const screenMat = new THREE.MeshBasicMaterial({
      map: textures.scrTex,
      toneMapped: false,
      alphaTest: 0.5,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: textures.shadowTex,
      transparent: true,
      depthWrite: false,
    });

    const groundGeo = new THREE.PlaneGeometry(60, 60);
    const baseGeo = createRoundedBoxGeometry(W, D, T, 0.12, B, true);
    const deckGeo = new THREE.PlaneGeometry(DW, DD);
    const hingeGeo = new THREE.CylinderGeometry(0.04, 0.04, 3.0, 24);
    const shellGeo = createRoundedBoxGeometry(W, LH, 0.04, 0.1, 0.014, false);
    const bezelGeo = new THREE.ShapeGeometry(createRoundedShape(W - 0.06, LH - 0.05, 0.07), 10);
    const screenGeo = new THREE.PlaneGeometry(SW, SH);
    const shadowGeo = new THREE.PlaneGeometry(5.4, 4.2);

    return {
      aluMat,
      groundMat,
      deckMat,
      bezelMat,
      screenMat,
      shadowMat,
      groundGeo,
      baseGeo,
      deckGeo,
      hingeGeo,
      shellGeo,
      bezelGeo,
      screenGeo,
      shadowGeo,
    };
  }, [textures]);

  // Initial canvas draws + re-draw deck once fonts are ready
  useEffect(() => {
    drawWhiteScreen(textures.scrC, textures.scrTex);
    drawDeckCanvas(textures.deckC, textures.deckTex, isMobile);

    if (typeof document !== 'undefined' && 'fonts' in document) {
      void document.fonts.ready.then(() => {
        drawDeckCanvas(textures.deckC, textures.deckTex, isMobile);
      });
    }
  }, [textures, isMobile]);

  // Intro lid animation: opens from almost closed to -0.21 rad over 2.4s
  useEffect(() => {
    const lidState = lidStateRef.current;
    lidState.a = MACBOOK_INTRO.lidClosedAngle;
    const tween = gsap.to(lidState, {
      a: MACBOOK_INTRO.lidOpenAngle,
      duration: MACBOOK_INTRO.lidOpenDuration,
      ease: 'power3.inOut',
      delay: MACBOOK_INTRO.lidOpenDelay,
    });
    return () => {
      tween.kill();
    };
  }, []);

  // Compute open-screen world center + normal and update CatmullRomCurve3 on resize/aspect change
  useEffect(() => {
    const lap = lapRef.current;
    const lid = lidRef.current;
    const scr = screenRef.current;
    if (!lap || !lid || !scr) return;

    const prevLidRot = lid.rotation.x;
    const prevLapRotY = lap.rotation.y;
    const prevLapRotX = lap.rotation.x;

    lid.rotation.x = MACBOOK_INTRO.lidOpenAngle;
    lap.rotation.set(0, 0, 0);
    lap.updateMatrixWorld(true);

    scr.getWorldPosition(scWorldRef.current);
    const q = new THREE.Quaternion();
    scr.getWorldQuaternion(q);
    snWorldRef.current.set(0, 0, 1).applyQuaternion(q);

    lid.rotation.x = prevLidRot;
    lap.rotation.set(prevLapRotX, prevLapRotY, 0);

    const asp = size.width / Math.max(1, size.height);
    const hFovRad = 2 * Math.atan(Math.tan(V_FOV_RAD / 2) * asp);
    const half = Math.min(V_FOV_RAD, hFovRad) / 2;

    const A = C0.clone().addScaledVector(DIR_A, (2.6 / Math.sin(half)) * 1.12);
    const B2 = scWorldRef.current
      .clone()
      .addScaledVector(snWorldRef.current, 3.05 / Math.sin(half));
    const vh = Math.min(SH, SW / asp);
    const dEnd = (vh / 2 / Math.tan(V_FOV_RAD / 2)) * 0.86;
    const C = scWorldRef.current.clone().addScaledVector(snWorldRef.current, dEnd);

    curveRef.current = new THREE.CatmullRomCurve3([A, B2, C], false, 'catmullrom', 0.5);
  }, [size.width, size.height]);

  // Dispose geometries, materials, and textures on unmount
  useEffect(() => {
    return () => {
      Object.values(textures).forEach((item) => {
        if (item instanceof THREE.Texture) item.dispose();
      });
      Object.values(assets).forEach((item) => {
        if (item instanceof THREE.BufferGeometry || item instanceof THREE.Material) {
          item.dispose();
        }
      });
    };
  }, [textures, assets]);

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = scrollProgressRef.current || 0;
    progRef.current += (target - progRef.current) * (1 - Math.exp(-dt * 9));
    const prog = progRef.current;

    const k = 1 - Math.exp(-dt * 4);
    const ptr = pointerRef.current || { x: 0, y: 0 };
    smoothMouseRef.current.x += (ptr.x - smoothMouseRef.current.x) * k;
    smoothMouseRef.current.y += (ptr.y - smoothMouseRef.current.y) * k;

    const curve = curveRef.current;
    if (curve) {
      curve.getPoint(ss(0, 1, prog), camPointRef.current);
      camera.position.copy(camPointRef.current);
      lookTargetRef.current.lerpVectors(TA, scWorldRef.current, ss(0, 0.65, prog));
      camera.lookAt(lookTargetRef.current);
    }

    if (vignetteRef?.current) {
      vignetteRef.current.style.opacity = String(1 - ss(0.3, 0.62, prog));
    }
    onDampedProgress?.(prog);

    const par = 1 - ss(0, 0.5, prog);
    if (lapRef.current) {
      lapRef.current.rotation.y =
        0.5 * (1 - ss(0, 0.6, prog)) + smoothMouseRef.current.x * 0.22 * par;
      lapRef.current.rotation.x = smoothMouseRef.current.y * 0.05 * par;
    }
    if (lidRef.current) {
      if (prog > 0.02 && lidStateRef.current.a > MACBOOK_INTRO.lidOpenAngle) {
        lidStateRef.current.a = THREE.MathUtils.lerp(
          lidStateRef.current.a,
          MACBOOK_INTRO.lidOpenAngle,
          Math.min(1, dt * 10)
        );
      }
      lidRef.current.rotation.x = lidStateRef.current.a;
    }
  });

  const shadowMapSize = isMobile ? 1024 : 2048;

  return (
    <>
      <ambientLight intensity={0.06} />
      <spotLight
        position={[-6, 11, 3]}
        intensity={2.4}
        distance={40}
        angle={0.6}
        penumbra={0.9}
        decay={1}
        castShadow
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[6, 3, -6]} intensity={0.35} />

      {/* Ground surface */}
      <mesh
        geometry={assets.groundGeo}
        material={assets.groundMat}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      />

      {/* MacBook Pro 16" */}
      <group ref={lapRef}>
        <mesh
          geometry={assets.baseGeo}
          material={assets.aluMat}
          position={[0, TOP / 2, 0]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={assets.deckGeo}
          material={assets.deckMat}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, TOP + 0.0015, 0]}
          receiveShadow
        />
        <mesh
          geometry={assets.hingeGeo}
          material={assets.aluMat}
          rotation={[0, 0, Math.PI / 2]}
          position={[0, TOP + 0.04, -D / 2 - 0.005]}
        />

        <group ref={lidRef} position={[0, TOP + 0.045, -D / 2 + 0.02]}>
          <mesh
            geometry={assets.shellGeo}
            material={assets.aluMat}
            position={[0, LH / 2, 0]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={assets.bezelGeo}
            material={assets.bezelMat}
            position={[0, LH / 2, 0.0345]}
          />
          <mesh
            ref={screenRef}
            geometry={assets.screenGeo}
            material={assets.screenMat}
            position={[0, 0.125 + SH / 2, 0.0358]}
          />
          <pointLight position={[0, 1.2, 0.7]} intensity={0.5} distance={3.5} color="#ffffff" />
        </group>

        {/* Soft contact shadow under chassis */}
        <mesh
          geometry={assets.shadowGeo}
          material={assets.shadowMat}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.003, 0]}
        />
      </group>
    </>
  );
}

export interface MacBookSceneProps {
  scrollProgressRef: MutableRefObject<number>;
  pointerRef: MutableRefObject<{ x: number; y: number }>;
  vignetteRef?: MutableRefObject<HTMLDivElement | null>;
  onDampedProgress?: (progress: number) => void;
  isVisible?: boolean;
}

export default function MacBookScene({
  scrollProgressRef,
  pointerRef,
  vignetteRef,
  onDampedProgress,
  isVisible = true,
}: MacBookSceneProps) {
  const isMobile =
    typeof window !== 'undefined' && window.innerWidth < BREAKPOINTS.tabletMin;

  return (
    <Canvas
      shadows
      dpr={isMobile ? [1, 1.5] : [1, 1.75]}
      frameloop={isVisible ? 'always' : 'never'}
      camera={{ position: [1.5, 4.2, 4.8], fov: V_FOV_DEG, near: 0.1, far: 80 }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.1,
      }}
      className="w-full h-full block"
    >
      <color attach="background" args={['#070707']} />
      <fog attach="fog" args={['#070707', 13, 30]} />

      {/* Studio soft-box reflections via drei Environment + Lightformers (no external HDR) */}
      <Environment resolution={256}>
        <mesh scale={30}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color="#050505" side={THREE.BackSide} />
        </mesh>
        <Lightformer
          form="rect"
          intensity={5}
          color="#ffffff"
          position={[-8, 10, 4]}
          scale={[10, 5, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.5}
          color="#ffffff"
          position={[9, 4, -3]}
          scale={[1.2, 8, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#ffffff"
          position={[0, 9, -8]}
          scale={[14, 2, 1]}
          target={[0, 0, 0]}
        />
      </Environment>

      <MacBookRig
        scrollProgressRef={scrollProgressRef}
        pointerRef={pointerRef}
        vignetteRef={vignetteRef}
        onDampedProgress={onDampedProgress}
        isMobile={isMobile}
      />
    </Canvas>
  );
}
