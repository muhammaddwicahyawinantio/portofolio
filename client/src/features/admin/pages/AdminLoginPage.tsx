import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MotionConfig, motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useAdminAuth } from '../useAdminAuth.js';
import { BrandMark, EXPO, useAdminTheme } from '../ui/index.js';
import '../ui/admin.css';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export function AdminLoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, login, isLoggingIn } = useAdminAuth();
  const { theme, palette, toggleTheme } = useAdminTheme();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/admin" replace />;
  }

  async function onSubmit(values: z.infer<typeof loginSchema>) {
    setServerError('');
    try {
      await login(values);
      navigate('/admin', { replace: true });
    } catch (err: any) {
      setServerError(err?.message || 'Sign in failed');
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <main
        data-theme={theme}
        data-palette={palette}
        className="adm flex flex-col items-center justify-center p-4 sm:p-6"
      >
        <div className="adm-mesh" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="adm-btn adm-btn-sm fixed right-4 top-4 z-10 sm:right-6 sm:top-6"
        >
          {theme === 'dark' ? (
            <Sun size={15} aria-hidden="true" />
          ) : (
            <Moon size={15} aria-hidden="true" />
          )}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>

        <motion.section
          aria-label="Admin sign in"
          initial={{ opacity: 0, y: 20, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, ease: EXPO }}
          className="adm-pane w-full max-w-[420px] p-6 sm:p-8 flex flex-col gap-6"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-[12px] bg-[var(--adm-pill)] text-[var(--adm-on-pill)]">
                <BrandMark className="h-4 w-4" />
              </span>
              <span className="adm-display text-xl font-semibold tracking-tight">DC</span>
            </div>
            <span className="adm-mono adm-faint text-[11px] uppercase tracking-wider">ADMIN</span>
          </div>

          <div className="flex flex-col gap-1">
            <h1 className="adm-display text-[28px] font-semibold leading-tight tracking-[-0.025em]">
              Welcome back
            </h1>
            <p className="adm-muted text-[14px]">
              Sign in to manage projects, bookings, and media.
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="rounded-[14px] border border-[var(--adm-bad)] bg-[var(--adm-bad-soft)] px-4 py-2.5 text-[13px] font-medium"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="login-email"
                className="adm-mono adm-muted text-[11px] uppercase tracking-wider"
              >
                EMAIL
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@dwiscript.my.id"
                {...register('email')}
                aria-invalid={Boolean(errors.email)}
                className="adm-input"
              />
              {errors.email && (
                <span className="text-xs font-semibold text-[var(--adm-bad)]">
                  {errors.email.message}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="login-password"
                className="adm-mono adm-muted text-[11px] uppercase tracking-wider"
              >
                PASSWORD
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter password"
                  {...register('password')}
                  aria-invalid={Boolean(errors.password)}
                  className="adm-input pr-16"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="adm-mono adm-muted hover:text-[var(--adm-text)] absolute right-3 top-1/2 -translate-y-1/2 text-[11px] uppercase"
                >
                  {showPassword ? 'HIDE' : 'SHOW'}
                </button>
              </div>
              {errors.password && (
                <span className="text-xs font-semibold text-[var(--adm-bad)]">
                  {errors.password.message}
                </span>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoggingIn}
                className="adm-btn adm-btn-ink w-full"
              >
                {isLoggingIn ? 'Signing in...' : 'Sign in'}
              </button>
            </div>
          </form>

          <footer className="border-t border-[var(--adm-line)] pt-4 text-center">
            <span className="adm-mono adm-faint text-[11px] uppercase tracking-wider">
              Restricted area
            </span>
          </footer>
        </motion.section>
      </main>
    </MotionConfig>
  );
}
