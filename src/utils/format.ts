import type { InterviewStatus } from '../types/api';

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatDateShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatStatusLabel(status: InterviewStatus): string {
  switch (status) {
    case 'report_generated':
      return 'Report ready';
    case 'completed':
      return 'Completed';
    case 'in_progress':
      return 'In progress';
    case 'paused':
      return 'Paused';
    case 'abandoned':
      return 'Ended early';
    default:
      return 'Draft';
  }
}

export function scoreToneClass(score: number): string {
  if (score >= 7.5) return 'text-emerald-700 dark:text-emerald-400';
  if (score >= 5) return 'text-amber-700 dark:text-amber-400';
  return 'text-red-700 dark:text-red-400';
}

export function recommendedQuestionsForDuration(minutes: number): number {
  switch (minutes) {
    case 15:
      return 4;
    case 30:
      return 6;
    case 45:
      return 9;
    case 60:
      return 12;
    default:
      return 6;
  }
}
