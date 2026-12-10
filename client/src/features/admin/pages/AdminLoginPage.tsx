import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '../../../components/ui/Button.jsx';
import { useAdminAuth } from '../useAdminAuth.js';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export function AdminLoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, login, isLoggingIn } = useAdminAuth();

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
    <main className="min-h-screen bg-bg flex flex-col items-center justify-center p-gutter-md">
      <section
        aria-label="Admin sign in"
        className="w-full max-w-[400px] bg-surface border border-line rounded p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between">
          <span className="font-display text-2xl font-semibold tracking-tight text-ink">DC</span>
          <span className="type-mono-sm uppercase text-gray-700">ADMIN</span>
        </div>

        <div className="flex flex-col gap-1">
          <h1 className="type-headline-lg text-ink">Welcome back</h1>
          <p className="text-base text-gray-700">
            Sign in to manage projects, bookings, and media.
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="border border-ink bg-bg rounded px-3.5 py-2.5 text-sm text-ink"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-gutter-sm pt-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-email" className="type-mono-sm uppercase text-gray-700">
              EMAIL
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@dwiscript.my.id"
              {...register('email')}
              className="w-full bg-bg border border-line rounded px-3.5 py-2.5 text-base text-ink placeholder:text-gray-500 focus:border-ink"
            />
            {errors.email && <span className="text-xs text-ink">{errors.email.message}</span>}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-password" className="type-mono-sm uppercase text-gray-700">
              PASSWORD
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter password"
                {...register('password')}
                className="w-full bg-bg border border-line rounded px-3.5 py-2.5 pr-16 text-base text-ink placeholder:text-gray-500 focus:border-ink"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 type-mono-sm uppercase text-gray-700 hover:text-ink"
              >
                {showPassword ? 'HIDE' : 'SHOW'}
              </button>
            </div>
            {errors.password && (
              <span className="text-xs text-ink">{errors.password.message}</span>
            )}
          </div>

          <div className="pt-2">
            <Button type="submit" size="lg" disabled={isLoggingIn} className="w-full">
              {isLoggingIn ? 'Signing in...' : 'Sign in'}
            </Button>
          </div>
        </form>

        <footer className="pt-gutter-sm border-t border-line text-center">
          <span className="type-mono-sm uppercase text-gray-700">Restricted area</span>
        </footer>
      </section>
    </main>
  );
}
