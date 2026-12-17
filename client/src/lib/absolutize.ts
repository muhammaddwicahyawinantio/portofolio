const API_ORIGIN = import.meta.env.VITE_API_URL ?? '';

const shouldPrefixWithApiOrigin = (p: string) =>
  p.startsWith('/uploads/') || p.startsWith('/api/') || /^\/[^/]+\.pdf$/i.test(p);

export function resolveApiUrl(p?: string | null): string {
  if (!p) return '';
  if (p.startsWith('/game-thumbs/')) {
    return p.replace('/game-thumbs/', '/rive-game/');
  }
  if (!API_ORIGIN) return p;
  return shouldPrefixWithApiOrigin(p) ? `${API_ORIGIN}${p}` : p;
}

export function absolutize<T>(v: T): T {
  if (typeof v === 'string') {
    if (v.startsWith('/game-thumbs/')) {
      return v.replace('/game-thumbs/', '/rive-game/') as T;
    }
    if (!API_ORIGIN) return v;
    return (shouldPrefixWithApiOrigin(v) ? `${API_ORIGIN}${v}` : v) as T;
  }
  if (Array.isArray(v)) return v.map(absolutize) as T;
  if (v && typeof v === 'object') {
    return Object.fromEntries(
      Object.entries(v).map(([k, x]) => [k, absolutize(x)])
    ) as T;
  }
  return v;
}

export const assetUrl = (p?: string | null) => resolveApiUrl(p);