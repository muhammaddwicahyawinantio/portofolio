import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getSupabaseClient } from '../config/supabase.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { throwIfDbError } from '../repositories/dbErrors.js';
import { mapUser } from '../repositories/mappers.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: env.COOKIE_SECURE,
    path: '/api',
    maxAge: SEVEN_DAYS_MS,
  };
}

export async function loginUser({ email, password }: { email: string; password: string }) {
  const supabase = getSupabaseClient();
  const { data: user, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', email.toLowerCase())
    .maybeSingle();
  throwIfDbError(error);

  if (!user) {
    throw new AppError('Invalid email or password', {
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
    });
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw new AppError('Invalid email or password', {
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
    });
  }

  const nowIso = new Date().toISOString();
  const { data: updatedUser, error: updateError } = await supabase
    .from('users')
    .update({ last_login_at: nowIso })
    .eq('id', user.id)
    .select('*')
    .single();
  throwIfDbError(updateError);

  const mapped = mapUser(updatedUser)!;
  const token = jwt.sign(
    {
      sub: mapped._id,
      email: mapped.email,
      name: mapped.name,
      role: mapped.role,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );

  return {
    token,
    user: {
      _id: mapped._id,
      email: mapped.email,
      name: mapped.name,
      role: mapped.role,
      lastLoginAt: mapped.lastLoginAt,
    },
  };
}

export async function getUserById(userId: string) {
  const supabase = getSupabaseClient();
  const { data: user, error } = await supabase
    .from('users')
    .select('id, email, name, role, last_login_at, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();
  throwIfDbError(error);

  if (!user) {
    throw new AppError('User not found', { statusCode: 401, code: 'UNAUTHORIZED' });
  }
  return mapUser(user);
}
