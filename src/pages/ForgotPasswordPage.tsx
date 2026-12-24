import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiErrorMessage } from '../services/api';
import { AlertBanner, Button, Field, inputClass } from '../components/common/UI';
import { PublicHeader } from '../components/layout/PublicHeader';
import { SketchCard } from '../components/sketch/SketchKit';

export function ForgotPasswordPage() {
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [devToken, setDevToken] = useState<string | null>(null);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const res = await api.post<{
        success: true;
        data: { message: string; devResetToken?: string };
      }>('/auth/forgot-password', { email });
      setInfo(res.data.data.message);
      if (res.data.data.devResetToken) {
        setDevToken(res.data.data.devResetToken);
        setToken(res.data.data.devResetToken);
      }
      setStep('reset');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword });
      setStep('done');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF5] dark:bg-[#1A1816] flex flex-col">
      <PublicHeader />
      <main className="flex-1 flex items-center justify-center px-6 py-16">
        <SketchCard strong className="w-full max-w-md p-8 space-y-5">
          <div className="space-y-1">
            <p className="font-typewriter text-[11px] text-[#C2410C] dark:text-orange-400">
              account recovery
            </p>
            <h1 className="font-hand text-4xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
              Reset your password
            </h1>
            <p className="text-sm text-[#57534E] dark:text-stone-400">
              Generate a one-time token and pick a fresh password.
            </p>
          </div>

          {error && <AlertBanner tone="error" message={error} onDismiss={() => setError(null)} />}
          {info && <AlertBanner tone="info" message={info} />}

          {devToken && step === 'reset' && (
            <div className="sketch-dashed bg-[#FEF9C3]/55 dark:bg-yellow-950/30 p-3.5 text-xs text-[#422006] dark:text-yellow-200 space-y-1">
              <p className="font-typewriter font-medium">
                Development preview token (no SMTP mailer configured)
              </p>
              <p className="font-typewriter break-all select-all">{devToken}</p>
            </div>
          )}

          {step === 'request' && (
            <form onSubmit={handleRequest} className="space-y-4">
              <Field label="Account email" htmlFor="reset-email">
                <input
                  id="reset-email"
                  type="email"
                  required
                  className={inputClass}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </Field>
              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? 'Generating token...' : 'Send reset token →'}
              </Button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={handleReset} className="space-y-4">
              <Field label="Reset token" htmlFor="reset-token">
                <input
                  id="reset-token"
                  type="text"
                  required
                  className={`${inputClass} font-typewriter text-xs`}
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                />
              </Field>
              <Field label="New password" htmlFor="new-password" hint="Minimum 8 characters">
                <input
                  id="new-password"
                  type="password"
                  required
                  minLength={8}
                  className={inputClass}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </Field>
              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? 'Updating...' : 'Update password →'}
              </Button>
            </form>
          )}

          {step === 'done' && (
            <div className="space-y-4">
              <AlertBanner
                tone="success"
                message="Your password is updated. Sign in with your new credentials."
              />
              <Link to="/login" className="block">
                <Button className="w-full" size="lg">
                  Return to sign in →
                </Button>
              </Link>
            </div>
          )}

          <p className="text-center text-sm text-[#57534E] dark:text-stone-400">
            <Link
              to="/login"
              className="font-typewriter text-xs text-[#C2410C] dark:text-orange-400 hover:underline"
            >
              ← Back to sign in
            </Link>
          </p>
        </SketchCard>
      </main>
    </div>
  );
}
