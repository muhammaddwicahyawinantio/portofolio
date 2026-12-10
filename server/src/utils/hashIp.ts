import crypto from 'node:crypto';
import { env } from '../config/env.js';

export function hashIp(ip: string | undefined | null): string {
  if (!ip) return '';
  return crypto.createHmac('sha256', env.IP_HASH_SALT).update(String(ip)).digest('hex');
}
