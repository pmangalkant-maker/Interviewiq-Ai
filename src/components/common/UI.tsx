import React from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed active:translate-x-[1px] active:translate-y-[1px]';

  const variants = {
    primary:
      'bg-[#C2410C] text-[#FFFDF9] border-2 border-[#1C1917] shadow-[3px_3px_0px_#1C1917] hover:bg-[#9A3412] hover-wobble dark:bg-orange-600 dark:border-stone-200 dark:shadow-[3px_3px_0px_rgba(0,0,0,0.65)] dark:hover:bg-orange-500',
    secondary:
      'bg-[#1C1917] text-[#FFFDF9] border-2 border-[#1C1917] shadow-[3px_3px_0px_rgba(194,65,12,0.5)] hover:bg-[#292524] hover-wobble dark:bg-stone-100 dark:text-stone-900 dark:border-stone-100 dark:shadow-[3px_3px_0px_rgba(234,88,12,0.6)]',
    outline:
      'bg-[#FFF9F0] text-[#1C1917] border-[1.5px] border-[#292524] shadow-[2px_2px_0px_rgba(28,25,23,0.16)] hover:bg-[#FEF3C7]/45 dark:bg-[#24211E] dark:text-stone-100 dark:border-stone-500 dark:shadow-[2px_2px_0px_rgba(0,0,0,0.45)] dark:hover:bg-stone-800',
    ghost:
      'bg-transparent text-[#292524] border border-transparent hover:bg-[#E7E5E4]/60 dark:text-stone-300 dark:hover:bg-stone-800',
    danger:
      'bg-[#B91C1C] text-[#FFFDF9] border-2 border-[#1C1917] shadow-[3px_3px_0px_rgba(28,25,23,0.3)] hover:bg-[#991B1B] dark:bg-red-700 dark:border-stone-300',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs min-h-[36px]',
    md: 'px-4 py-2 text-sm min-h-[40px]',
    lg: 'px-5 py-2.5 text-sm min-h-[44px]',
  };

  return (
    <button
      type={type}
      style={
        variant === 'ghost'
          ? { borderRadius: '8px' }
          : { borderRadius: '10px 4px 9px 5px / 5px 9px 4px 10px' }
      }
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    />
  );
}

// Semantic alias for sketch-system naming consistency
export const SketchButton = Button;

export function Field({
  label,
  error,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={htmlFor}
        className="block font-typewriter text-xs font-medium text-[#292524] dark:text-stone-300"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-[#B91C1C] dark:text-red-400" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[#57534E] dark:text-stone-400">{hint}</p>
      ) : null}
    </div>
  );
}

export const inputClass =
  'w-full rounded-[7px_3px_6px_4px] border-[1.5px] border-[#44403C] dark:border-stone-600 bg-[#FFFDF9] dark:bg-[#1E1B18] px-3.5 py-2.5 text-sm text-[#1C1917] dark:text-stone-100 placeholder:text-[#78716C] dark:placeholder:text-stone-500 focus:border-[#C2410C] focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20 transition-colors';

export const NotebookInput = Field;

export function AlertBanner({
  tone = 'error',
  message,
  action,
  onDismiss,
}: {
  tone?: 'error' | 'success' | 'info';
  message: string;
  action?: React.ReactNode;
  onDismiss?: () => void;
}) {
  const styles = {
    error:
      'border-[#B91C1C] bg-[#FEE2E2]/55 text-[#7F1D1D] dark:border-red-700 dark:bg-red-950/40 dark:text-red-200',
    success:
      'border-[#15803D] bg-[#DCFCE7]/55 text-[#14532D] dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200',
    info:
      'border-[#44403C] bg-[#FEF9C3]/45 text-[#292524] dark:border-stone-600 dark:bg-stone-800/70 dark:text-stone-200',
  };

  return (
    <div
      style={{ borderRadius: '9px 4px 8px 5px / 5px 8px 4px 9px' }}
      className={`flex flex-wrap items-start justify-between gap-3 border-[1.5px] px-4 py-3 text-sm shadow-[2px_2px_0px_rgba(28,25,23,0.12)] ${styles[tone]}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        {tone === 'success' ? (
          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
        ) : (
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
        )}
        <p className="leading-relaxed">{message}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {action}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="sketch-dashed bg-[#FFF9F0]/80 dark:bg-[#24211E]/70 px-6 py-12 text-center space-y-3">
      <p className="font-hand text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">{title}</p>
      <p className="max-w-md mx-auto text-sm text-[#57534E] dark:text-stone-400 leading-relaxed">
        {description}
      </p>
      {action && <div className="pt-2 flex justify-center">{action}</div>}
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/45 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="sketch-box-strong w-full max-w-md bg-[#FFFDF9] dark:bg-[#24211E] p-6">
        <h3
          id="confirm-modal-title"
          className="font-hand text-2xl font-bold text-[#1C1917] dark:text-[#F5F0E8]"
        >
          {title}
        </h3>
        <p className="mt-2 text-sm text-[#57534E] dark:text-stone-300 leading-relaxed">
          {description}
        </p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <Button variant="outline" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Working...' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function PageLoader({ label = 'Opening your notebook...' }: { label?: string }) {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center gap-3">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#D6D3D1] dark:border-stone-700 border-t-[#C2410C]" />
      <span className="font-hand text-xl text-[#57534E] dark:text-stone-400">{label}</span>
    </div>
  );
}
