import type { Request } from 'express';
import geoip from 'geoip-lite';

export interface IpLocation {
  country: string;
  region: string;
  city: string;
}

export function normalizeIp(rawIp: string | undefined | null): string {
  if (!rawIp) return 'unknown';
  let ip = rawIp.trim();
  if (!ip) return 'unknown';

  // Handle comma-separated X-Forwarded-For values
  if (ip.includes(',')) {
    ip = ip.split(',')[0].trim();
  }

  // Strip IPv6-mapped IPv4 prefix (::ffff:1.2.3.4)
  if (ip.startsWith('::ffff:')) {
    ip = ip.slice(7);
  }

  // Strip port if IPv4:port
  if (/^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(ip)) {
    ip = ip.split(':')[0];
  }

  return ip || 'unknown';
}

export function extractClientIp(req: Pick<Request, 'headers' | 'socket' | 'ip'>): string {
  const xff = req.headers['x-forwarded-for'];
  const firstForwarded = Array.isArray(xff) ? xff[0] : xff;
  if (firstForwarded) {
    return normalizeIp(firstForwarded);
  }
  return normalizeIp(req.socket?.remoteAddress || req.ip);
}

export function isPrivateOrLocalIp(ip: string): boolean {
  if (!ip || ip === 'unknown' || ip === '::1' || ip === 'localhost') return true;
  if (ip.startsWith('127.') || ip.startsWith('10.') || ip.startsWith('192.168.')) return true;
  if (ip.startsWith('172.')) {
    const second = Number(ip.split('.')[1]);
    if (second >= 16 && second <= 31) return true;
  }
  if (ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80:')) return true;
  return false;
}

export function lookupIpLocation(ip: string): IpLocation {
  if (isPrivateOrLocalIp(ip)) {
    return { country: 'Local', region: '', city: 'Unknown' };
  }

  try {
    const hit = geoip.lookup(ip);
    if (!hit) {
      return { country: 'Local', region: '', city: 'Unknown' };
    }
    return {
      country: hit.country || 'Local',
      region: hit.region || '',
      city: hit.city || 'Unknown',
    };
  } catch {
    return { country: 'Local', region: '', city: 'Unknown' };
  }
}
