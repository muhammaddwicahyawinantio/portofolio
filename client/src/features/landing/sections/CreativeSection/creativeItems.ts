export type CreativeKind = 'GAME' | '3D';

export interface CreativeItemData {
  title: string;
  kind: CreativeKind;
  caption: string;
  href: string;
  src: string;
}

// Replace `src` with custom assets in `public/rive-game/` or `public/creative/` if desired;
// when empty or failed to load, the 16:9 grayscale canvas placeholder is generated automatically.
export const DEFAULT_CREATIVE_ITEMS: CreativeItemData[] = [
  {
    title: 'Sniper Scope',
    kind: 'GAME',
    caption: 'Interactive rifle scope',
    href: '/game?play=sniper-scope',
    src: '/rive-game/thumbnail-snipergame.png',
  },
  { title: 'Orbit Field', kind: '3D', caption: 'WebGL scene', href: '/3d', src: '' },
  {
    title: 'Studio Run',
    kind: 'GAME',
    caption: 'WebGL2 runner game',
    href: '/game?play=studio-run',
    src: '/rive-game/thumbnail-studio-run.png',
  },
  { title: 'Glass Cube', kind: '3D', caption: 'Three.js', href: '/3d', src: '' },
  {
    title: 'The Brave Knight',
    kind: 'GAME',
    caption: 'WebGL2 boss-fight game',
    href: '/game?play=the-brave-knight',
    src: '/rive-game/thumbnail-the-brave-knight.png',
  },
  { title: 'Light Study', kind: '3D', caption: 'Three.js', href: '/3d', src: '' },
];

const TONES: Array<[string, string, string]> = [
  ['#161616', '#3b3b3b', '#f5f5f5'],
  ['#f1f1f1', '#cdcdcd', '#111111'],
  ['#2a2a2a', '#6a6a6a', '#fafafa'],
  ['#e4e4e4', '#9d9d9d', '#0a0a0a'],
];

const createRng = (seed: number) => {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export function generateCreativePlaceholder(
  item: CreativeItemData,
  index: number
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 960;
  c.height = 540;
  const x = c.getContext('2d');
  if (!x) return c;

  const [a, b, ink] = TONES[index % TONES.length];
  const r = createRng(index * 97 + 3);
  const g = x.createLinearGradient(0, 0, 960, 540);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  x.fillStyle = g;
  x.fillRect(0, 0, 960, 540);
  x.fillStyle = ink;
  x.strokeStyle = ink;

  if (item.kind === 'GAME') {
    const cell = 48;
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 12; col++) {
        const v = r();
        x.globalAlpha = row === 5 ? 0.9 : v > 0.72 ? 0.12 + v * 0.35 : 0;
        x.fillRect(192 + col * cell + 3, 120 + row * cell + 3, cell - 6, cell - 6);
      }
    }
    x.globalAlpha = 1;
    x.fillRect(192 + Math.floor(r() * 8 + 1) * cell, 120 + 4 * cell, cell, cell);
  } else {
    const cx = 480;
    const cy = 280;
    const s = 110;
    x.lineWidth = 2;
    x.globalAlpha = 0.25;
    [180, 240, 300].forEach((R) => {
      x.beginPath();
      x.ellipse(cx, cy, R, R * 0.38, -0.35, 0, 6.2832);
      x.stroke();
    });
    const v = [-90, -30, 30, 90, 150, 210].map(
      (d) =>
        [
          cx + Math.cos((d * Math.PI) / 180) * s,
          cy + Math.sin((d * Math.PI) / 180) * s,
        ] as [number, number]
    );
    const m: [number, number] = [cx, cy];
    const faces: Array<[Array<[number, number]>, number]> = [
      [[v[0], v[1], m, v[5]], 0.95],
      [[v[1], v[2], v[3], m], 0.55],
      [[v[5], m, v[3], v[4]], 0.28],
    ];
    faces.forEach(([f, al]) => {
      x.globalAlpha = al;
      x.beginPath();
      f.forEach((p, k) => (k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
      x.closePath();
      x.fill();
    });
  }

  x.globalAlpha = 0.7;
  x.font = '500 20px ui-monospace, Menlo, monospace';
  x.fillText(`0${index + 1} / ${item.kind}`, 40, 52);
  x.fillText(item.title.toUpperCase(), 40, 504);
  return c;
}

export type CreativeSource = HTMLCanvasElement | HTMLImageElement;

export function loadCreativeSource(
  item: CreativeItemData,
  index: number
): Promise<CreativeSource> {
  if (!item.src) {
    return Promise.resolve(generateCreativePlaceholder(item, index));
  }

  const loadViaCorsBlob = (): Promise<CreativeSource> =>
    fetch(item.src, { mode: 'cors', cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) throw new Error('Image fetch failed');
        return res.blob();
      })
      .then(
        (blob) =>
          new Promise<CreativeSource>((res) => {
            const objUrl = URL.createObjectURL(blob);
            const im = new Image();
            im.onload = () => {
              URL.revokeObjectURL(objUrl);
              res(im);
            };
            im.onerror = () => {
              URL.revokeObjectURL(objUrl);
              res(generateCreativePlaceholder(item, index));
            };
            im.src = objUrl;
          })
      )
      .catch(() => generateCreativePlaceholder(item, index));

  return new Promise((resolve) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => resolve(im);
    im.onerror = () => {
      void loadViaCorsBlob().then(resolve);
    };
    im.src = item.src;
  });
}

export function sourceToDataUrl(source: CreativeSource): string {
  const cv = document.createElement('canvas');
  const w = source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
  const h = source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;
  cv.width = w || 640;
  cv.height = h || 800;
  const ctx = cv.getContext('2d');
  if (ctx) ctx.drawImage(source, 0, 0);
  return cv.toDataURL('image/jpeg', 0.85);
}
