const API_ORIGIN = import.meta.env.VITE_API_URL ?? '';

const shouldPrefixWithApiOrigin = (p: string) =>
  p.startsWith('/uploads/') || p.startsWith('/api/') || p.startsWith('/game-thumbs/');

export function resolveApiUrl(p?: string | null): string {
  if (!p) return '';
  if (!API_ORIGIN) return p;
  return shouldPrefixWithApiOrigin(p) ? `${API_ORIGIN}${p}` : p;
}

export function absolutize<T>(v: T): T {
  if (!API_ORIGIN) return v;
  if (typeof v === 'string') {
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