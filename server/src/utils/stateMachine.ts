import { ApiError } from './ApiError.ts';

export type InterviewStatus =
  | 'created'
  | 'in_progress'
  | 'paused'
  | 'completed'
  | 'abandoned'
  | 'report_generated';

const ALLOWED_TRANSITIONS: Record<InterviewStatus, InterviewStatus[]> = {
  created: ['in_progress', 'abandoned'],
  in_progress: ['paused', 'completed', 'abandoned'],
  paused: ['in_progress', 'completed', 'abandoned'],
  completed: ['report_generated'],
  abandoned: ['report_generated'],
  report_generated: [],
};

export function canTransitionStatus(from: InterviewStatus, to: InterviewStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function assertValidTransition(from: InterviewStatus, to: InterviewStatus): void {
  if (!canTransitionStatus(from, to)) {
    throw new ApiError(
      409,
      `Cannot transition interview from "${from}" to "${to}".`,
      'INVALID_STATE_TRANSITION'
    );
  }
}

export function isSessionEditable(status: InterviewStatus): boolean {
  return status === 'created' || status === 'in_progress';
}
