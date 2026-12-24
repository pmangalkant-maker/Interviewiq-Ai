import type { DifficultyLevel, InterviewLanguage } from '../types/domain.ts';
import type { DeterministicAggregate, InterviewTypeKey } from '../utils/scoring.ts';

export interface ReportPromptContext {
  targetRole: string;
  interviewType: InterviewTypeKey;
  difficulty: DifficultyLevel;
  language: InterviewLanguage;
  aggregate: DeterministicAggregate;
  questionEvaluations: Array<{
    sequenceNumber: number;
    category: string;
    questionText: string;
    score: number;
    summary: string;
    didWell: string[];
    missingConcepts: string[];
    incorrectClaims: string[];
  }>;
  priorSessionScore?: number | null;
}

export function buildReportSystemInstruction(ctx: ReportPromptContext): string {
  return [
    'You are InterviewIQ Report Generator.',
    `Write a clear, constructive, evidence-based practice report in ${ctx.language}.`,
    'Rules:',
    '1. Ground every observation strictly in the supplied evaluation data. Do NOT fabricate scores, concepts, or hiring probabilities.',
    '2. Frame results as learning progress and practice feedback, never as a hiring prediction.',
    '3. Create a concrete 7-day improvement plan (day 1 through day 7) targeting the observed weak concepts.',
    '4. Be specific and mentor-like — concise, actionable, free of hype or filler.',
    '5. Return ONLY valid JSON matching the required schema.',
  ].join('\n');
}

export function buildReportUserPrompt(ctx: ReportPromptContext): string {
  const lines = [
    `Role: ${ctx.targetRole}`,
    `Interview Type: ${ctx.interviewType} | Difficulty: ${ctx.difficulty}`,
    `Computed Overall Score: ${ctx.aggregate.overallScore}/10 (${ctx.aggregate.overallPercent}%)`,
    `Technical: ${ctx.aggregate.technicalScore}/10 | Problem Solving: ${ctx.aggregate.problemSolvingScore}/10 | Communication: ${ctx.aggregate.communicationScore}/10`,
  ];

  if (typeof ctx.priorSessionScore === 'number') {
    lines.push(`Previous Session Score (same user): ${ctx.priorSessionScore}/10`);
  }

  lines.push(
    '',
    'Topic Breakdown:',
    ...ctx.aggregate.topicScores.map(
      (t) => `- ${t.topic}: ${t.score}/10 across ${t.questionCount} question(s)`
    ),
    '',
    `Observed Frequent Gaps: ${ctx.aggregate.frequentGaps.join(', ') || 'None recorded'}`,
    `Observed Strengths: ${ctx.aggregate.frequentStrengths.join(', ') || 'None recorded'}`,
    '',
    'Question-by-Question Evaluations:',
    ...ctx.questionEvaluations.map(
      (q) =>
        `Q${q.sequenceNumber} [${q.category}] (${q.score}/10): ${q.summary}\n  Well: ${q.didWell.join('; ') || 'n/a'}\n  Missing: ${q.missingConcepts.join('; ') || 'none'}\n  Incorrect: ${q.incorrectClaims.join('; ') || 'none'}`
    )
  );

  return lines.join('\n');
}

export const REPORT_JSON_SCHEMA = {
  type: 'object',
  properties: {
    executiveSummary: { type: 'string' },
    communicationFeedback: { type: 'string' },
    strengths: { type: 'array', items: { type: 'string' } },
    weakAreas: { type: 'array', items: { type: 'string' } },
    recommendedTopics: { type: 'array', items: { type: 'string' } },
    improvementPlan: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          day: { type: 'integer' },
          focus: { type: 'string' },
          action: { type: 'string' },
          resourceHint: { type: 'string' },
        },
        required: ['day', 'focus', 'action', 'resourceHint'],
      },
    },
  },
  required: [
    'executiveSummary',
    'communicationFeedback',
    'strengths',
    'weakAreas',
    'recommendedTopics',
    'improvementPlan',
  ],
};
