import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  SUPABASE_URL: z.string().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().default(''),
  MONGODB_URI: z.string().default(''),
  JWT_SECRET: z
    .string()
    .min(16)
    .default('dev-only-change-me-to-a-32-plus-char-random-secret'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? process.env.NODE_ENV === 'production' : v === 'true')),
  TRUST_PROXY: z.coerce.number().int().min(0).default(1),
  STORAGE_DRIVER: z.enum(['local', 'cloudinary']).default('local'),
  UPLOAD_DIR: z.string().default('./uploads'),
  GLB_MAX_MB: z.coerce.number().int().positive().default(25),
  MP3_MAX_MB: z.coerce.number().int().positive().default(15),
  SMTP_HOST: z.string().default('127.0.0.1'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  MAIL_FROM: z.string().default('noreply@dwiscript.my.id'),
  GROQ_API_KEY: z.string().default(''),
  GROQ_MODEL: z.string().default('openai/gpt-oss-120b'),
  GROQ_BASE_URL: z.string().default('https://api.groq.com/openai/v1'),
  CHAT_LOG_RETENTION_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  IP_HASH_SALT: z.string().default('dev-only-ip-hash-salt-change-me'),
  GA_PROPERTY_ID: z.string().default(''),
  GA_CREDENTIALS: z.string().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

if (parsed.data.NODE_ENV === 'production') {
  const prodErrors: string[] = [];
  if (
    !process.env.JWT_SECRET ||
    parsed.data.JWT_SECRET === 'dev-only-change-me-to-a-32-plus-char-random-secret' ||
    parsed.data.JWT_SECRET.length < 32
  ) {
    prodErrors.push('JWT_SECRET must be set to a random string of at least 32 characters in production');
  }
  if (
    !process.env.IP_HASH_SALT ||
    parsed.data.IP_HASH_SALT === 'dev-only-ip-hash-salt-change-me' ||
    parsed.data.IP_HASH_SALT.length < 16
  ) {
    prodErrors.push('IP_HASH_SALT must be set to a non-default secret of at least 16 characters in production');
  }
  if (!process.env.SUPABASE_URL || !parsed.data.SUPABASE_URL) {
    prodErrors.push('SUPABASE_URL must be explicitly set in production');
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !parsed.data.SUPABASE_SERVICE_ROLE_KEY) {
    prodErrors.push('SUPABASE_SERVICE_ROLE_KEY must be explicitly set in production');
  }
  if (!process.env.CLIENT_ORIGIN) {
    prodErrors.push('CLIENT_ORIGIN must be explicitly set in production');
  }
  if (prodErrors.length > 0) {
    console.error('Production environment validation failed:\n - ' + prodErrors.join('\n - '));
    process.exit(1);
  }
}

export const allowedOrigins = parsed.data.CLIENT_ORIGIN.split(',')
  .map((s) => s.trim())
  .filter(Boolean);

export const env = parsed.data;
