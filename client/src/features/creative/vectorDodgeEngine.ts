const HIGH_SCORE_KEY = 'pdwi_vector_dodge_high';
const CANVAS_W = 768;
const CANVAS_H = 480;
const SHIP_Y = 424;
const SHIP_SPEED = 420; // px per second

function readHighScore() {
  try {
    return Number.parseInt(window.localStorage.getItem(HIGH_SCORE_KEY) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

export interface VectorDodgeState {
  status: string;
  score: number;
  highScore: number;
}

function writeHighScore(score: number) {
  try {
    window.localStorage.setItem(HIGH_SCORE_KEY, String(score));
  } catch {
    // ignore storage errors
  }
}

function createInitialBlocks() {
  return [
    { x: 120, y: -40, w: 60, h: 22, speed: 175 },
    { x: 310, y: -160, w: 72, h: 22, speed: 195 },
    { x: 520, y: -280, w: 54, h: 22, speed: 215 },
    { x: 220, y: -390, w: 64, h: 22, speed: 185 },
    { x: 460, y: -500, w: 58, h: 22, speed: 205 },
  ];
}

/**
 * Pure vanilla JS 2D canvas engine for Vector Dodge (60fps, delta-time normalized).
 */
export function createVectorDodgeEngine(
  canvas: HTMLCanvasElement,
  onStateChange?: (state: VectorDodgeState) => void
) {
  const ctx = canvas?.getContext?.('2d');
  let rafId: number | null = null;
  let lastTime = 0;

  let status = 'READY'; // READY | ACTIVE | PAUSED | GAME OVER
  let score = 0;
  let highScore = readHighScore();
  let shipX = CANVAS_W / 2;
  let blocks = createInitialBlocks();

  const keys = { left: false, right: false };

  function emit() {
    onStateChange?.({ status, score, highScore });
  }

  function draw() {
    if (!ctx) return;

    ctx.fillStyle = '#FAFAFA';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle 1px Swiss grid
    ctx.strokeStyle = '#E6E6E6';
    ctx.lineWidth = 1;
    for (let gx = 64; gx < CANVAS_W; gx += 64) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, CANVAS_H);
      ctx.stroke();
    }
    for (let gy = 64; gy < CANVAS_H; gy += 64) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(CANVAS_W, gy);
      ctx.stroke();
    }

    // Falling monochrome obstacles
    ctx.fillStyle = '#0A0A0A';
    for (const b of blocks) {
      ctx.fillRect(b.x, b.y, b.w, b.h);
    }

    // Player vector triangle
    ctx.beginPath();
    ctx.moveTo(shipX, SHIP_Y - 18);
    ctx.lineTo(shipX - 14, SHIP_Y + 14);
    ctx.lineTo(shipX + 14, SHIP_Y + 14);
    ctx.closePath();
    ctx.fillStyle = '#0A0A0A';
    ctx.fill();
  }

  function checkCollision(b: { x: number; y: number; w: number; h: number }) {
    const shipLeft = shipX - 11;
    const shipRight = shipX + 11;
    const shipTop = SHIP_Y - 14;
    const shipBottom = SHIP_Y + 12;
    return (
      shipRight > b.x &&
      shipLeft < b.x + b.w &&
      shipBottom > b.y &&
      shipTop < b.y + b.h
    );
  }

  function tick(timestamp: number) {
    if (status !== 'ACTIVE') return;
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
    lastTime = timestamp;

    if (keys.left) shipX = Math.max(24, shipX - SHIP_SPEED * dt);
    if (keys.right) shipX = Math.min(CANVAS_W - 24, shipX + SHIP_SPEED * dt);

    const difficultyBoost = 1 + Math.min(1.2, score / 1500);

    for (const b of blocks) {
      b.y += b.speed * difficultyBoost * dt;
      if (checkCollision(b)) {
        status = 'GAME OVER';
        if (score > highScore) {
          highScore = score;
          writeHighScore(highScore);
        }
        draw();
        emit();
        return;
      }

      if (b.y > CANVAS_H) {
        b.y = -24 - Math.random() * 80;
        b.x = Math.floor(Math.random() * (CANVAS_W - b.w));
        score += 10;
        if (score > highScore) {
          highScore = score;
          writeHighScore(highScore);
        }
        emit();
      }
    }

    draw();
    rafId = window.requestAnimationFrame(tick);
  }

  function startOrToggle() {
    if (status === 'GAME OVER') {
      reset();
      status = 'ACTIVE';
      lastTime = 0;
      emit();
      rafId = window.requestAnimationFrame(tick);
      return;
    }

    if (status === 'ACTIVE') {
      status = 'PAUSED';
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = null;
      emit();
    } else {
      status = 'ACTIVE';
      lastTime = 0;
      emit();
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function reset() {
    if (rafId) window.cancelAnimationFrame(rafId);
    rafId = null;
    status = 'READY';
    score = 0;
    shipX = CANVAS_W / 2;
    blocks = createInitialBlocks();
    lastTime = 0;
    draw();
    emit();
  }

  function setMove(dir: 'left' | 'right', active: boolean) {
    keys[dir] = active;
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    if (e.code === 'Space') {
      e.preventDefault();
      startOrToggle();
    } else if (e.code === 'KeyR') {
      reset();
    }
  }

  function onKeyUp(e: KeyboardEvent) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
  }

  function onVisibilityChange() {
    if (document.hidden && status === 'ACTIVE') {
      startOrToggle();
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  document.addEventListener('visibilitychange', onVisibilityChange);

  draw();
  emit();

  return {
    startOrToggle,
    reset,
    setMove,
    destroy() {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    },
  };
}
