import { describe, expect, it } from 'vitest';
import {
  assertValidTransition,
  canTransitionStatus,
  isSessionEditable,
} from '../server/src/utils/stateMachine.ts';

describe('Interview state machine', () => {
  it('allows valid lifecycle transitions', () => {
    expect(canTransitionStatus('in_progress', 'paused')).toBe(true);
    expect(canTransitionStatus('paused', 'in_progress')).toBe(true);
    expect(canTransitionStatus('in_progress', 'completed')).toBe(true);
    expect(canTransitionStatus('completed', 'report_generated')).toBe(true);
  });

  it('prevents reopening completed or reported sessions', () => {
    expect(canTransitionStatus('completed', 'in_progress')).toBe(false);
    expect(canTransitionStatus('report_generated', 'in_progress')).toBe(false);
    expect(() => assertValidTransition('report_generated', 'in_progress')).toThrow();
    expect(isSessionEditable('completed')).toBe(false);
    expect(isSessionEditable('report_generated')).toBe(false);
  });
});
