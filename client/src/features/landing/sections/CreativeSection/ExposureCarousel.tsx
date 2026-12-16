import { useEffect, useRef, type RefObject } from 'react';
import {
  loadCreativeSource,
  sourceToDataUrl,
  type CreativeItemData,
  type CreativeSource,
} from './creativeItems.js';

export interface ExposureCursorState {
  active: boolean;
  x: number;
  y: number;
  text: string;
}

export interface ExposureCarouselProps {
  items: CreativeItemData[];
  streak?: number;
  gap?: number;
  radius?: number;
  stageRef: RefObject<HTMLDivElement | null>;
  capRef: RefObject<HTMLDivElement | null>;
  onSectionIn: () => void;
  onEntered: () => void;
  onActiveChange: (index: number) => void;
  onCursorChange: (state: ExposureCursorState) => void;
  onEnterItem: (index: number, x: number, y: number) => void;
  onFallback: (urls: string[]) => void;
  onRegisterControls: (controls: {
    step: (d: number) => void;
    go: (i: number) => void;
    startEntry: () => void;
  }) => void;
  autoStart?: boolean;
}

const VERTEX_SHADER = `#version 300 es
in vec2 aPos; uniform vec2 uView; uniform vec2 uCard; uniform vec2 uCenter; out vec2 vUv; out vec2 vLocal;
void main(){ vec2 local=(aPos-0.5)*uCard; vec2 p=uCenter+local;
  gl_Position=vec4(p.x/(uView.x*0.5),-p.y/(uView.y*0.5),0.0,1.0); vUv=aPos; vLocal=local; }`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 vUv; in vec2 vLocal;
uniform sampler2D uImage; uniform vec2 uImageSize; uniform vec2 uCard; uniform float uStreak; uniform float uDir; uniform float uShow; uniform float uRadius; uniform float uPx;
out vec4 outColor;
vec2 cover(vec2 uv,vec2 box,vec2 img){ float rb=box.x/box.y; float ri=img.x/img.y; vec2 s=rb>ri?vec2(1.0,ri/rb):vec2(rb/ri,1.0); return (uv-0.5)*s+0.5; }
void main(){
  vec2 uv=cover(vUv,uCard,uImageSize); vec2 dx=dFdx(uv); vec2 dy=dFdy(uv);
  float autoLod=max(0.0,log2(max(length(dx*uImageSize),length(dy*uImageSize))));
  vec3 c;
  if(uStreak>0.0005){
    float jitter=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-0.5;
    float lod=max(autoLod,log2(uStreak*uImageSize.x/14.0)-0.5);
    vec3 sum=vec3(0.0); vec3 peak=vec3(0.0); float total=0.0;
    for(int k=0;k<14;k++){
      float f=max(0.0,(float(k)+jitter+0.5)/14.0);
      vec3 s=textureLod(uImage,uv+vec2(uDir*f*uStreak,0.0),lod).rgb;
      float w=exp(-2.5*f); sum+=s*w; total+=w; peak=max(peak,s*(1.0-0.6*f));
    }
    c=mix(sum/total,peak,0.25)*(1.0+uStreak*0.7);
  } else { c=textureGrad(uImage,uv,dx,dy).rgb; }
  vec2 q=abs(vLocal)-(uCard*0.5-uRadius);
  float d=length(max(q,0.0))+min(max(q.x,q.y),0.0)-uRadius;
  float a=clamp(0.5-d*uPx,0.0,1.0)*uShow;
  outColor=vec4(c*a,a);
}`;

const mod = (n: number, m: number) => ((n % m) + m) % m;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const eio3 = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const eio4 = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
const eio4s = (t: number) => (t < 0.5 ? 32 * t ** 3 : 4 * (-2 * t + 2) ** 3);

export function ExposureCarousel({
  items,
  streak = 0.7,
  gap = 0.08,
  radius = 6,
  stageRef,
  capRef,
  onSectionIn,
  onEntered,
  onActiveChange,
  onCursorChange,
  onEnterItem,
  onFallback,
  onRegisterControls,
  autoStart = true,
}: ExposureCarouselProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const callbacksRef = useRef({
    onSectionIn,
    onEntered,
    onActiveChange,
    onCursorChange,
    onEnterItem,
    onFallback,
    onRegisterControls,
    autoStart,
  });

  useEffect(() => {
    callbacksRef.current = {
      onSectionIn,
      onEntered,
      onActiveChange,
      onCursorChange,
      onEnterItem,
      onFallback,
      onRegisterControls,
      autoStart,
    };
  });

  useEffect(() => {
    const stage = stageRef.current;
    const el = canvasRef.current;
    if (!stage || !el || items.length === 0) return undefined;

    let disposed = false;
    let cleanupWebGL: (() => void) | null = null;

    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    void Promise.all(items.map((it, i) => loadCreativeSource(it, i))).then(
      (sources: CreativeSource[]) => {
        if (disposed) return;

        let gl: WebGL2RenderingContext | null = null;
        try {
          gl = el.getContext('webgl2', {
            antialias: true,
            alpha: true,
            premultipliedAlpha: true,
          });
        } catch {
          gl = null;
        }

        if (!gl || reduced) {
          callbacksRef.current.onFallback(sources.map(sourceToDataUrl));
          return;
        }

        const compile = (type: number, src: string) => {
          const o = gl!.createShader(type)!;
          gl!.shaderSource(o, src);
          gl!.compileShader(o);
          return o;
        };

        const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
        const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
        const prog = gl.createProgram()!;
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);

        const uc: Record<string, WebGLUniformLocation | null> = {};
        const u = (name: string) =>
          name in uc ? uc[name] : (uc[name] = gl!.getUniformLocation(prog, name));

        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        const vbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]),
          gl.STATIC_DRAW
        );
        const aPos = gl.getAttribLocation(prog, 'aPos');
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
        gl.bindVertexArray(null);

        const n = items.length;
        const slots = n * Math.ceil(11 / n);
        const photos = sources.map((s) => {
          const tex = gl!.createTexture()!;
          gl!.bindTexture(gl!.TEXTURE_2D, tex);
          gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, s);
          gl!.generateMipmap(gl!.TEXTURE_2D);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
          return {
            tex,
            w: s instanceof HTMLImageElement ? s.naturalWidth || s.width : s.width,
            h: s instanceof HTMLImageElement ? s.naturalHeight || s.height : s.height,
          };
        });

        const INTRO = { stagger: 0.22, dwell: 0.5, hold: 0.15, grow: 0.9, rest: 0.1, spread: 1.2 };
        const row = { pos: 0, target: 0, vel: 0 };
        let drag: { x: number; t: number; moved: number; id: number } | null = null;
        let seeking = false;
        let view = { w: 1, h: 1, dpr: 1 };
        let shown = 0;
        let speed = 0;
        let quiet = 0;
        let dir = -1;
        let lastPos = 0;
        let entry: { start: number; order: Map<number, number>; count: number } | null = null;
        let entryWanted = 0;
        let entryDone = false;
        let entryTime = 0;
        let entered = false;

        const growAt = () =>
          entry ? (entry.count - 1) * INTRO.stagger + INTRO.dwell + INTRO.hold : 0;
        const spreadAt = () => growAt() + INTRO.grow + INTRO.rest;
        const entryEnd = () => spreadAt() + INTRO.spread;

        const measure = () => {
          const padTop = 12;
          const avail = Math.max(220, view.h - padTop);
          const title = Math.min(44, Math.max(24, view.w * 0.032));
          const textH = 20 + title * 0.95 + 8 + 18 + 10 + 28;
          const isCompact = view.w < 600;
          const aspect = 16 / 9;
          const maxCardH = isCompact ? 150 : 275;
          const cardH = Math.min(
            maxCardH,
            Math.max(isCompact ? 120 : 150, (avail - textH) * 0.82),
            (view.w * (isCompact ? 0.78 : 0.44)) / aspect
          );
          const cardW = cardH * aspect;
          const cardTop = padTop + Math.max(0, (avail - cardH - textH) / 2);
          return {
            cardW,
            cardH,
            pitch: cardW * (1 + gap),
            y: cardTop + cardH / 2 - view.h / 2,
            textTop: cardTop + cardH + (isCompact ? 14 : 20),
            title,
          };
        };

        const streakFor = (v: number) =>
          Math.min(1, Math.abs(v) / 3000) * (0.05 + streak * 0.28);

        const place = (off: number, x: number) => {
          const rest = { x, scale: 1, show: 1, streak: streakFor(speed), dir, order: -1 };
          if (entryDone) return rest;
          if (!entry) return { ...rest, show: 0 };
          const seq = entry.order.get(Math.round(off));
          if (seq === undefined) return { ...rest, show: entryTime >= entryEnd() ? 1 : 0 };
          const grow = eio3(clamp01((entryTime - growAt()) / INTRO.grow));
          const p = clamp01((entryTime - spreadAt()) / INTRO.spread);
          return {
            x: x * eio4(p),
            scale: 0.5 + 0.5 * grow,
            show: entryTime >= seq * INTRO.stagger ? 1 : 0,
            streak: streakFor((x * eio4s(p)) / INTRO.spread),
            dir: Math.sign(x) || 1,
            order: seq,
          };
        };

        const draw = () => {
          const m = measure();
          gl!.viewport(0, 0, el.width, el.height);
          gl!.clearColor(0, 0, 0, 0);
          gl!.clear(gl!.COLOR_BUFFER_BIT);
          gl!.enable(gl!.BLEND);
          gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
          gl!.useProgram(prog);
          gl!.bindVertexArray(vao);
          gl!.uniform2f(u('uView'), view.w, view.h);
          gl!.uniform1f(u('uRadius'), radius);
          gl!.uniform1f(u('uPx'), view.dpr);
          gl!.uniform1i(u('uImage'), 0);
          gl!.activeTexture(gl!.TEXTURE0);

          const list: Array<{
            photo: { tex: WebGLTexture; w: number; h: number };
            x: number;
            scale: number;
            show: number;
            streak: number;
            dir: number;
            order: number;
          }> = [];

          for (let k = 0; k < slots; k++) {
            const off = mod(k - row.pos + slots / 2, slots) - slots / 2;
            const x = off * m.pitch;
            if (Math.abs(x) > view.w / 2 + m.cardW) continue;
            const at = place(off, x);
            if (at.show > 0) list.push({ photo: photos[k % n], ...at });
          }

          for (const c of list.sort((a, b) => a.order - b.order)) {
            gl!.uniform2f(u('uCenter'), c.x, m.y);
            gl!.uniform2f(u('uCard'), m.cardW * c.scale, m.cardH * c.scale);
            gl!.uniform2f(u('uImageSize'), c.photo.w, c.photo.h);
            gl!.uniform1f(u('uShow'), c.show);
            gl!.uniform1f(u('uStreak'), c.streak);
            gl!.uniform1f(u('uDir'), c.dir);
            gl!.bindTexture(gl!.TEXTURE_2D, c.photo.tex);
            gl!.drawArrays(gl!.TRIANGLES, 0, 6);
          }
          gl!.bindVertexArray(null);
        };

        const frame = (dt: number, now: number) => {
          if (!entryDone && !entry && entryWanted && now - entryWanted > 150) {
            const m = measure();
            const reach = Math.min(
              Math.floor((slots - 1) / 2),
              Math.ceil((view.w / 2 + m.cardW / 2) / m.pitch)
            );
            const order = new Map<number, number>();
            for (let d = reach; d >= 1; d--) {
              order.set(d, order.size).set(-d, order.size);
            }
            order.set(0, order.size);
            entry = { start: now, order, count: order.size };
            row.pos = row.target = lastPos = row.vel = 0;
            seeking = false;
            callbacksRef.current.onSectionIn();
          }

          if (entry) {
            entryTime = (now - entry.start) / 1000;
            if (entryTime > entryEnd()) {
              entry = null;
              entryDone = true;
              entered = true;
              callbacksRef.current.onEntered();
              callbacksRef.current.onActiveChange(shown);
            }
          }

          if (!entry) {
            if (!drag && seeking) {
              const k = 60;
              row.vel += (k * (row.target - row.pos) - 2 * Math.sqrt(k) * row.vel) * dt;
              row.pos += row.vel * dt;
            } else if (!drag) {
              row.pos += row.vel * dt;
              row.vel *= Math.exp(-dt * 3.2);
            }
          }

          if (Math.abs(row.pos - lastPos) > 1e-5) dir = row.pos > lastPos ? -1 : 1;
          speed +=
            ((Math.abs(row.pos - lastPos) * measure().pitch) / dt - speed) *
            (1 - Math.exp(-dt * 10));
          lastPos = row.pos;

          const settled =
            !drag &&
            (seeking
              ? Math.abs(row.target - row.pos) < 0.0004 && Math.abs(row.vel) < 0.002
              : Math.abs(row.vel) < 0.004);
          if (settled) {
            if (seeking) row.pos = row.target;
            row.vel = 0;
            seeking = false;
          }
          quiet = settled && speed < 2 ? quiet + dt : 0;

          const index = mod(Math.round(row.pos), slots) % n;
          if (index !== shown) {
            shown = index;
            if (entered) callbacksRef.current.onActiveChange(index);
          }
          draw();
          return quiet < 0.3 || (Boolean(entryWanted) && !entryDone);
        };

        let raf = 0;
        let last = 0;
        let onScreen = true;

        const tick = (now: number) => {
          const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
          last = now;
          raf =
            frame(dt, now) && onScreen && !document.hidden
              ? requestAnimationFrame(tick)
              : 0;
          if (!raf) last = 0;
        };

        const wake = () => {
          if (!raf && onScreen && !document.hidden) raf = requestAnimationFrame(tick);
        };

        const resize = () => {
          const maxDpr = window.innerWidth < 768 ? 1.25 : 2;
          const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
          el.width = Math.max(1, Math.round(el.clientWidth * dpr));
          el.height = Math.max(1, Math.round(el.clientHeight * dpr));
          view = {
            w: el.clientWidth,
            h: el.clientHeight,
            dpr: el.width / Math.max(1, el.clientWidth),
          };
          const m = measure();
          if (capRef.current) capRef.current.style.top = `${m.textTop}px`;
          stage.style.setProperty('--t', `${m.title}px`);
          wake();
        };

        const ro = new ResizeObserver(resize);
        ro.observe(el);
        resize();

        const io = new IntersectionObserver(
          ([e]) => {
            onScreen = Boolean(e?.isIntersecting);
            if (callbacksRef.current.autoStart && e && e.intersectionRatio >= 0.3 && !entryWanted) {
              entryWanted = performance.now();
            }
            wake();
          },
          { threshold: [0, 0.3] }
        );
        io.observe(stage);
        document.addEventListener('visibilitychange', wake);

        callbacksRef.current.onRegisterControls({
          step: (d: number) => {
            if (entry || !entryDone) return;
            row.target = Math.round(seeking ? row.target : row.pos) + d;
            seeking = true;
            wake();
          },
          go: (i: number) => {
            if (entry || !entryDone) return;
            const here = Math.round(seeking ? row.target : row.pos);
            let best = Infinity;
            for (let k = 0; k < slots; k++) {
              if (k % n !== i) continue;
              const off = mod(k - here + slots / 2, slots) - slots / 2;
              if (Math.abs(off) < Math.abs(best)) best = off;
            }
            row.target = here + best;
            seeking = true;
            wake();
          },
          startEntry: () => {
            if (entry || entryDone || entryWanted) return;
            entryWanted = performance.now() - 160;
            wake();
          },
        });

        const hit = (e: PointerEvent) => {
          const m = measure();
          const b = el.getBoundingClientRect();
          const x = e.clientX - b.left - view.w / 2;
          const y = e.clientY - b.top - view.h / 2 - m.y;
          const frac = row.pos - Math.round(row.pos);
          const off = Math.round(x / m.pitch + frac);
          if (
            Math.abs(x - (off - frac) * m.pitch) > m.cardW / 2 ||
            Math.abs(y) > m.cardH / 2
          ) {
            return null;
          }
          return { off, frac, index: mod(Math.round(row.pos) + off, slots) % n };
        };

        const hover = (e: PointerEvent) => {
          const h = !drag && entryDone && e.pointerType === 'mouse' ? hit(e) : null;
          if (h) {
            const mid = h.off === 0 && Math.abs(h.frac) < 0.2;
            callbacksRef.current.onCursorChange({
              active: true,
              x: e.clientX,
              y: e.clientY,
              text: mid ? `MASUK ${items[h.index].kind} ↗` : 'LIHAT',
            });
            el.style.cursor = 'none';
          } else {
            callbacksRef.current.onCursorChange({
              active: false,
              x: e.clientX,
              y: e.clientY,
              text: 'ENTER',
            });
            el.style.cursor = '';
          }
        };

        const onPointerDown = (e: PointerEvent) => {
          if (e.button !== 0 || entry) return;
          try {
            el.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
          drag = { x: e.clientX, t: performance.now(), moved: 0, id: e.pointerId };
          row.vel = 0;
          seeking = false;
          callbacksRef.current.onCursorChange({
            active: false,
            x: e.clientX,
            y: e.clientY,
            text: 'ENTER',
          });
          wake();
        };

        const onPointerMove = (e: PointerEvent) => {
          hover(e);
          if (!drag || e.pointerId !== drag.id) return;
          const now = performance.now();
          const dt = Math.max(1, now - drag.t) / 1000;
          const dx = e.clientX - drag.x;
          const d = -dx / measure().pitch;
          row.pos += d;
          row.vel = row.vel * 0.5 + (d / dt) * 0.5;
          drag.moved += Math.abs(dx);
          drag.x = e.clientX;
          drag.t = now;
          wake();
        };

        const onPointerUp = (e: PointerEvent) => {
          if (!drag || e.pointerId !== drag.id) return;
          const click = drag.moved < 6;
          if (performance.now() - drag.t > 90) row.vel = 0;
          drag = null;
          if (click && entryDone) {
            const h = hit(e);
            if (h && h.off === 0 && Math.abs(h.frac) < 0.2) {
              callbacksRef.current.onEnterItem(h.index, e.clientX, e.clientY);
            } else if (h) {
              row.target = Math.round(row.pos) + h.off;
              seeking = true;
            }
          } else if (!click) {
            row.vel = Math.max(-20, Math.min(20, row.vel));
          }
          hover(e);
          wake();
        };

        const onPointerLeave = (e: PointerEvent) => {
          callbacksRef.current.onCursorChange({
            active: false,
            x: e.clientX,
            y: e.clientY,
            text: 'ENTER',
          });
          el.style.cursor = '';
        };

        const onWheel = (e: WheelEvent) => {
          const d =
            e.shiftKey && !e.deltaX
              ? e.deltaY
              : Math.abs(e.deltaX) > Math.abs(e.deltaY)
                ? e.deltaX
                : 0;
          if (!d) return;
          e.preventDefault();
          if (entry || !entryDone) return;
          if (!seeking) row.target = row.pos;
          row.target += (d * (e.deltaMode === 1 ? 16 : 1)) / measure().pitch;
          seeking = true;
          wake();
        };

        el.addEventListener('pointerdown', onPointerDown);
        el.addEventListener('pointermove', onPointerMove);
        el.addEventListener('pointerup', onPointerUp);
        el.addEventListener('pointercancel', onPointerUp);
        el.addEventListener('pointerleave', onPointerLeave);
        el.addEventListener('wheel', onWheel, { passive: false });

        cleanupWebGL = () => {
          cancelAnimationFrame(raf);
          ro.disconnect();
          io.disconnect();
          document.removeEventListener('visibilitychange', wake);
          el.removeEventListener('pointerdown', onPointerDown);
          el.removeEventListener('pointermove', onPointerMove);
          el.removeEventListener('pointerup', onPointerUp);
          el.removeEventListener('pointercancel', onPointerUp);
          el.removeEventListener('pointerleave', onPointerLeave);
          el.removeEventListener('wheel', onWheel);
          photos.forEach((p) => gl!.deleteTexture(p.tex));
          gl!.deleteBuffer(vbo);
          gl!.deleteVertexArray(vao);
          gl!.deleteShader(vs);
          gl!.deleteShader(fs);
          gl!.deleteProgram(prog);
        };
      }
    );

    return () => {
      disposed = true;
      cleanupWebGL?.();
    };
  }, [items, streak, gap, radius, stageRef, capRef]);

  return <canvas ref={canvasRef} className="cx-canvas" aria-hidden="true" />;
}
