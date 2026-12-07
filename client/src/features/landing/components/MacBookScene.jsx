import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function createEditorialScreenTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  // Outer light editorial canvas (#FAFAFA)
  ctx.fillStyle = '#FAFAFA';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // macOS-style monochrome menubar
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, 34);
  ctx.fillStyle = '#E6E6E6';
  ctx.fillRect(0, 34, canvas.width, 1);

  ctx.fillStyle = '#0A0A0A';
  ctx.font = '600 13px "Inter", sans-serif';
  ctx.fillText('DC    Finder    Works    About    Contact', 22, 22);
  ctx.font = '500 12px "JetBrains Mono", monospace';
  ctx.fillText('WITA · UTC+8', 895, 21);

  // Centered window: portofoliodwi.app
  const wx = 72;
  const wy = 68;
  const ww = 880;
  const wh = 508;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(wx, wy, ww, wh);
  ctx.strokeStyle = '#E6E6E6';
  ctx.lineWidth = 2;
  ctx.strokeRect(wx, wy, ww, wh);

  // Window titlebar
  ctx.fillStyle = '#FAFAFA';
  ctx.fillRect(wx, wy, ww, 38);
  ctx.fillStyle = '#E6E6E6';
  ctx.fillRect(wx, wy + 38, ww, 1);

  // Window dots (strict monochrome)
  ctx.beginPath();
  ctx.arc(wx + 24, wy + 19, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#0A0A0A';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(wx + 42, wy + 19, 5, 0, Math.PI * 2);
  ctx.strokeStyle = '#0A0A0A';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(wx + 60, wy + 19, 5, 0, Math.PI * 2);
  ctx.strokeStyle = '#CFCFCF';
  ctx.stroke();

  ctx.fillStyle = '#0A0A0A';
  ctx.font = '500 12px "JetBrains Mono", monospace';
  ctx.fillText('portofoliodwi.app', wx + 380, wy + 23);

  // Headline inside window
  ctx.fillStyle = '#0A0A0A';
  ctx.font = '600 44px "Inter Tight", sans-serif';
  ctx.fillText('Selected work →', wx + 44, wy + 114);
  ctx.fillStyle = '#4A4A4A';
  ctx.font = '500 12px "JetBrains Mono", monospace';
  ctx.fillText('01 — 03 / (2026)', wx + 720, wy + 110);

  ctx.fillStyle = '#E6E6E6';
  ctx.fillRect(wx + 44, wy + 136, ww - 88, 1);

  // Three crisp monochrome editorial project thumbnails
  const cardW = 248;
  const cardH = 290;
  const gap = 24;
  const labels = [
    ['01 / 06', 'Full-Stack Web App'],
    ['02 / 06', 'Editorial Platform'],
    ['03 / 06', 'Interactive 3D Lab'],
  ];

  labels.forEach(([idx, name], i) => {
    const cx = wx + 44 + i * (cardW + gap);
    const cy = wy + 168;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx, cy, cardW, cardH);
    ctx.strokeStyle = '#E6E6E6';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx, cy, cardW, cardH);

    // Abstract monochrome architectural thumbnail
    ctx.fillStyle = i === 1 ? '#141414' : '#F2F2F2';
    ctx.fillRect(cx + 1, cy + 1, cardW - 2, 194);
    ctx.strokeStyle = i === 1 ? '#262626' : '#E0E0E0';
    for (let gx = cx + 32; gx < cx + cardW; gx += 32) {
      ctx.beginPath();
      ctx.moveTo(gx, cy + 1);
      ctx.lineTo(gx, cy + 195);
      ctx.stroke();
    }
    ctx.fillStyle = i === 1 ? '#FAFAFA' : '#0A0A0A';
    ctx.fillRect(cx + 28, cy + 48 + i * 16, cardW - 56, 26);
    ctx.fillStyle = i === 1 ? '#8A8A8A' : '#8A8A8A';
    ctx.fillRect(cx + 28, cy + 88 + i * 16, cardW - 110, 10);

    // Caption
    ctx.fillStyle = '#4A4A4A';
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillText(idx, cx + 16, cy + 224);
    ctx.fillStyle = '#0A0A0A';
    ctx.font = '600 16px "Inter Tight", sans-serif';
    ctx.fillText(name, cx + 16, cy + 252);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function MacBookRig({ scrollProgressRef, pointerRef }) {
  const groupRef = useRef(null);
  const screenTexture = useMemo(() => createEditorialScreenTexture(), []);

  useEffect(() => {
    return () => {
      screenTexture.dispose();
    };
  }, [screenTexture]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const progress = scrollProgressRef.current || 0;
    const pointer = pointerRef.current || { x: 0, y: 0 };
    const damp = Math.min(1, delta * 6);

    if (groupRef.current) {
      const idleY = Math.sin(t * 1.1) * 0.045 * (1 - progress);
      const targetRotY = (pointer.x * 0.16 - 0.12) * (1 - progress);
      const targetRotX = (pointer.y * 0.08 + 0.08) * (1 - progress);

      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        idleY - 0.35 + progress * 0.08,
        damp
      );
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotY,
        damp
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetRotX,
        damp
      );
    }

    // Scroll-scrubbed zoom straight into the MacBook screen
    const targetCamZ = THREE.MathUtils.lerp(4.4, 1.05, progress);
    const targetCamY = THREE.MathUtils.lerp(0.55, 0.56, progress);
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetCamZ, damp);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetCamY, damp);
    state.camera.lookAt(0, THREE.MathUtils.lerp(0.28, 0.56, progress), 0);
  });

  return (
    <group ref={groupRef} position={[0, -0.35, 0]}>
      {/* Unibody Base Chassis */}
      <mesh position={[0, 0, 0.45]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 0.08, 1.85]} />
        <meshStandardMaterial color="#D6D6D6" metalness={0.55} roughness={0.35} />
      </mesh>

      {/* Recessed Keyboard Deck */}
      <mesh position={[0, 0.045, 0.25]}>
        <boxGeometry args={[2.32, 0.015, 0.88]} />
        <meshStandardMaterial color="#181818" roughness={0.75} metalness={0.1} />
      </mesh>

      {/* Trackpad */}
      <mesh position={[0, 0.044, 0.96]}>
        <boxGeometry args={[0.92, 0.01, 0.52]} />
        <meshStandardMaterial color="#C8C8C8" roughness={0.4} metalness={0.45} />
      </mesh>

      {/* Hinge Cylinder */}
      <mesh position={[0, 0.05, -0.46]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 2.2, 24]} />
        <meshStandardMaterial color="#242424" metalness={0.4} roughness={0.5} />
      </mesh>

      {/* Lid + Screen Assembly */}
      <group position={[0, 0.06, -0.46]} rotation={[-0.14, 0, 0]}>
        {/* Aluminum Outer Shell */}
        <mesh position={[0, 0.92, -0.02]}>
          <boxGeometry args={[2.8, 1.82, 0.055]} />
          <meshStandardMaterial color="#DCDCDC" metalness={0.6} roughness={0.3} />
        </mesh>

        {/* Matte Black Bezel */}
        <mesh position={[0, 0.92, 0.012]}>
          <planeGeometry args={[2.72, 1.74]} />
          <meshStandardMaterial color="#0A0A0A" roughness={0.45} metalness={0.2} />
        </mesh>

        {/* Editorial Screen Surface */}
        <mesh position={[0, 0.92, 0.018]}>
          <planeGeometry args={[2.56, 1.6]} />
          <meshBasicMaterial map={screenTexture} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

export default function MacBookScene({ scrollProgressRef, pointerRef, isVisible = true }) {
  return (
    <Canvas
      dpr={[1, 2]}
      frameloop={isVisible ? 'always' : 'never'}
      camera={{ position: [0, 0.55, 4.4], fov: 35, near: 0.1, far: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      className="w-full h-full"
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[4, 6, 5]} intensity={1.3} />
      <directionalLight position={[-4, 3, -3]} intensity={0.45} />
      <MacBookRig scrollProgressRef={scrollProgressRef} pointerRef={pointerRef} />
    </Canvas>
  );
}
