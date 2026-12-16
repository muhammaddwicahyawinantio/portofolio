import { resolveApiUrl } from '../../../lib/absolutize.js';

export interface RiveDownloadProgress {
  loadedBytes: number;
  totalBytes: number | null;
  percent: number;
  fromCache: boolean;
}

const memoryCache = new Map<string, ArrayBuffer>();

export function clearRiveAssetMemoryCache(): void {
  memoryCache.clear();
}

export function formatMegabytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function decodePayload(bytes: Uint8Array, seedBase64: string | null): ArrayBuffer {
  if (!seedBase64) {
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  }

  const rawSeed = globalThis.atob(seedBase64);
  const key = new Uint8Array(rawSeed.length);
  for (let i = 0; i < rawSeed.length; i++) {
    key[i] = rawSeed.charCodeAt(i);
  }

  const out = new Uint8Array(bytes.byteLength);
  const keyLen = key.length || 1;
  for (let i = 0; i < bytes.byteLength; i++) {
    out[i] = bytes[i] ^ key[i % keyLen];
  }
  return out.buffer;
}

export async function loadRiveBufferWithProgress(
  url: string,
  options: {
    signal?: AbortSignal;
    onProgress?: (progress: RiveDownloadProgress) => void;
  } = {}
): Promise<ArrayBuffer> {
  const { signal, onProgress } = options;
  const resolvedUrl = resolveApiUrl(url);

  const memHit = memoryCache.get(resolvedUrl);
  if (memHit) {
    onProgress?.({
      loadedBytes: memHit.byteLength,
      totalBytes: memHit.byteLength,
      percent: 100,
      fromCache: true,
    });
    return memHit.slice(0);
  }

  onProgress?.({
    loadedBytes: 0,
    totalBytes: null,
    percent: 0,
    fromCache: false,
  });

  const response = await fetch(resolvedUrl, {
    signal,
    cache: 'no-store',
    headers: {
      'X-Game-Client': 'dwiscript-stage',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to download game asset (${response.status})`);
  }

  const seedHeader = response.headers.get('x-payload-seed');
  const rawLength = response.headers.get('content-length');
  const parsedTotal = rawLength ? Number(rawLength) : NaN;
  const totalBytes = Number.isFinite(parsedTotal) && parsedTotal > 0 ? parsedTotal : null;

  if (!response.body || typeof response.body.getReader !== 'function') {
    const rawBuf = new Uint8Array(await response.arrayBuffer());
    const decoded = decodePayload(rawBuf, seedHeader);
    memoryCache.set(resolvedUrl, decoded);
    onProgress?.({
      loadedBytes: decoded.byteLength,
      totalBytes: decoded.byteLength,
      percent: 100,
      fromCache: false,
    });
    return decoded.slice(0);
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loadedBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loadedBytes += value.byteLength;
      const percent = totalBytes
        ? Math.min(99, Math.round((loadedBytes / totalBytes) * 100))
        : Math.min(92, Math.round((1 - Math.exp(-loadedBytes / (6 * 1024 * 1024))) * 95));
      onProgress?.({
        loadedBytes,
        totalBytes,
        percent,
        fromCache: false,
      });
    }
  }

  const merged = new Uint8Array(loadedBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const decoded = decodePayload(merged, seedHeader);
  memoryCache.set(resolvedUrl, decoded);

  onProgress?.({
    loadedBytes: decoded.byteLength,
    totalBytes: decoded.byteLength,
    percent: 100,
    fromCache: false,
  });

  return decoded.slice(0);
}
