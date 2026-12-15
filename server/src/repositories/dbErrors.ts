import type { PostgrestError } from '@supabase/supabase-js';

export interface DbErrorWithCode extends Error {
  code?: string;
  details?: string;
  hint?: string;
}

export function throwIfDbError(error: PostgrestError | null): void {
  if (!error) return;
  const err = new Error(error.message) as DbErrorWithCode;
  err.code = error.code;
  err.details = error.details;
  err.hint = error.hint;
  throw err;
}
