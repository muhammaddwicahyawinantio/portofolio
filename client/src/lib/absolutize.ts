const API_ORIGIN = import.meta.env.VITE_API_URL ?? '';

export function absolutize<T>(v: T): T {
  if (!API_ORIGIN) return v;
  if (typeof v === 'string') {
    return (v.startsWith('/uploads/') ? `${API_ORIGIN}${v}` : v) as T;
  }
  if (Array.isArray(v)) return v.map(absolutize) as T;
  if (v && typeof v === 'object') {
    return Object.fromEntries(
      Object.entries(v).map(([k, x]) => [k, absolutize(x)])
    ) as T;
  }
  return v;
}

export const assetUrl = (p?: string | null) =>
  !p ? '' : p.startsWith('/uploads/') ? `${API_ORIGIN}${p}` : p;