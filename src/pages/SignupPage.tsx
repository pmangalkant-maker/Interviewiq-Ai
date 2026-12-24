import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api, getApiErrorMessage } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { AlertBanner, Button, Field, inputClass } from '../components/common/UI';
import { PublicHeader } from '../components/layout/PublicHeader';
import { SketchCard } from '../components/sketch/SketchKit';
import type { User } from '../types/api';

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  targetRole: z.string().min(2, 'Select a target role'),
  experienceLevel: z.enum(['Student / Fresher', '0-2 Years', '2-5 Years', '5+ Years']),
});

type SignupValues = z.infer<typeof signupSchema>;

const TARGET_ROLES = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'MERN Stack Developer',
  'AI/ML Engineer',
  'Software Development Engineer',
  'Data Analyst',
  'General HR Interview',
];

export function SignupPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      targetRole: 'Full Stack Developer',
      experienceLevel: 'Student / Fresher',
    },
  });

  const onSubmit = async (values: SignupValues) => {
    setError(null);
    try {
      const res = await api.post<{ success: true; data: { user: User; token: string } }>(
        '/auth/register',
        values
      );
      setSession(res.data.data.user, res.data.data.token);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF5] dark:bg-[#1A1816] flex flex-col">
      <PublicHeader />
      <main className="flex-1 flex items-center justify-center px-6 py-14">
        <SketchCard strong rotate="right" className="w-full max-w-md p-8">
          <div className="mb-6 space-y-1">
            <p className="font-typewriter text-[11px] text-[#C2410C] dark:text-orange-400">
              new candidate log
            </p>
            <h1 className="font-hand text-4xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
              Start your prep notebook
            </h1>
            <p className="text-sm text-[#57534E] dark:text-stone-400">
              Everything you practice stays private to your account.
            </p>
          </div>

          {error && (
            <div className="mb-5">
              <AlertBanner tone="error" message={error} onDismiss={() => setError(null)} />
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Field label="Full name" htmlFor="name" error={errors.name?.message}>
              <input
                id="name"
                type="text"
                autoComplete="name"
                className={inputClass}
                placeholder="Aarav Mehta"
                {...register('name')}
              />
            </Field>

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

            <Field
              label="Password"
              htmlFor="password"
              hint="Minimum 8 characters"
              error={errors.password?.message}
            >
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                className={inputClass}
                placeholder="Create a strong password"
                {...register('password')}
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Target role" htmlFor="targetRole" error={errors.targetRole?.message}>
                <select id="targetRole" className={inputClass} {...register('targetRole')}>
                  {TARGET_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </Field>

              <Field
                label="Experience level"
                htmlFor="experienceLevel"
                error={errors.experienceLevel?.message}
              >
                <select
                  id="experienceLevel"
                  className={inputClass}
                  {...register('experienceLevel')}
                >
                  <option value="Student / Fresher">Student / Fresher</option>
                  <option value="0-2 Years">0-2 Years</option>
                  <option value="2-5 Years">2-5 Years</option>
                  <option value="5+ Years">5+ Years</option>
                </select>
              </Field>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
              {isSubmitting ? 'Creating notebook...' : 'Create account →'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[#57534E] dark:text-stone-400">
            Already have one?{' '}
            <Link
              to="/login"
              className="font-hand text-xl font-bold text-[#C2410C] dark:text-orange-400 underline underline-offset-2"
            >
              Sign in
            </Link>
          </p>
        </SketchCard>
      </main>
    </div>
  );
}
