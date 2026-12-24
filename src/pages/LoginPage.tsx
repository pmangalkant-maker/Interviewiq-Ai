import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api, getApiErrorMessage } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { AlertBanner, Button, Field, inputClass } from '../components/common/UI';
import { PublicHeader } from '../components/layout/PublicHeader';
import { SketchCard } from '../components/sketch/SketchKit';
import type { User } from '../types/api';

const loginFormSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setSession = useAuthStore((s) => s.setSession);
  const [error, setError] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setError(null);
    try {
      const res = await api.post<{ success: true; data: { user: User; token: string } }>(
        '/auth/login',
        values
      );
      setSession(res.data.data.user, res.data.data.token);
      navigate(from, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF5] dark:bg-[#1A1816] flex flex-col">
      <PublicHeader />
      <main className="flex-1 flex items-center justify-center px-6 py-16">
        <SketchCard strong rotate="left" className="w-full max-w-md p-8">
          <div className="mb-6 space-y-1">
            <p className="font-typewriter text-[11px] text-[#C2410C] dark:text-orange-400">
              welcome back
            </p>
            <h1 className="font-hand text-4xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
              Open your notebook
            </h1>
            <p className="text-sm text-[#57534E] dark:text-stone-400">
              Pick up your mock interviews, reports, and progress notes.
            </p>
          </div>

          {error && (
            <div className="mb-5">
              <AlertBanner tone="error" message={error} onDismiss={() => setError(null)} />
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Field label="Email address" htmlFor="email" error={errors.email?.message}>
              <input
                id="email"
                type="email"
                autoComplete="email"
                className={inputClass}
                placeholder="you@example.com"
                {...register('email')}
              />
            </Field>

            <Field label="Password" htmlFor="password" error={errors.password?.message}>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                className={inputClass}
                placeholder="Enter your password"
                {...register('password')}
              />
            </Field>

            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="font-typewriter text-xs text-[#C2410C] dark:text-orange-400 hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign in →'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[#57534E] dark:text-stone-400">
            First time here?{' '}
            <Link
              to="/signup"
              className="font-hand text-xl font-bold text-[#C2410C] dark:text-orange-400 underline underline-offset-2"
            >
              Start a notebook
            </Link>
          </p>
        </SketchCard>
      </main>
    </div>
  );
}
