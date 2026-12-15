import { getSupabaseClient } from './supabase.js';
import { logger } from './logger.js';

let dbConnected = false;

export async function connectDatabase() {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('profiles').select('id').limit(1);
  if (error) {
    dbConnected = false;
    throw new Error(`Supabase PostgreSQL check failed: ${error.message}`);
  }
  dbConnected = true;
  logger.info('Supabase PostgreSQL connected');
  return supabase;
}

export async function disconnectDatabase() {
  dbConnected = false;
  logger.info('Supabase PostgreSQL disconnected');
}

export async function checkDatabaseHealth(): Promise<'connected' | 'disconnected'> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('profiles').select('id').limit(1);
    dbConnected = !error;
    return dbConnected ? 'connected' : 'disconnected';
  } catch {
    dbConnected = false;
    return 'disconnected';
  }
}

export function isDatabaseConnected(): boolean {
  return dbConnected;
}
