export type InterviewTypeKey = 'Technical' | 'HR' | 'Behavioral' | 'Coding';

export interface RubricWeights {
  technicalCorrectness: number;
  conceptualDepth: number;
  problemSolving: number;
  clarity: number;
  structure: number;
}

export const RUBRIC_WEIGHTS_BY_TYPE: Record<InterviewTypeKey, RubricWeights> = {
  Technical: {
    technicalCorrectness: 0.4,
    conceptualDepth: 0.2,
    problemSolving: 0.2,
    clarity: 0.1,
    structure: 0.1,
  },
  Coding: {
    technicalCorrectness: 0.4,
    conceptualDepth: 0.15,
    problemSolving: 0.25,
    clarity: 0.1,
    structure: 0.1,
  },
  HR: {
    technicalCorrectness: 0.15,
    conceptualDepth: 0.2,
    problemSolving: 0.2,
    clarity: 0.25,
    structure: 0.2,
  },
  Behavioral: {
    technicalCorrectness: 0.1,
    conceptualDepth: 0.2,
    problemSolving: 0.25,
    clarity: 0.2,
    structure: 0.25,
  },
};

export interface CriterionScores {
  technicalCorrectness: number; // 0-10
  conceptualDepth: number; // 0-10
  problemSolving: number; // 0-10
  clarity: number; // 0-10
  structure: number; // 0-10
}

function clampTen(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(10, Math.round(value * 10) / 10));
}

export function computeWeightedAnswerScore(
  criteria: CriterionScores,
  interviewType: InterviewTypeKey
): number {
  const weights = RUBRIC_WEIGHTS_BY_TYPE[interviewType] || RUBRIC_WEIGHTS_BY_TYPE.Technical;
  const raw =
    clampTen(criteria.technicalCorrectness) * weights.technicalCorrectness +
    clampTen(criteria.conceptualDepth) * weights.conceptualDepth +
    clampTen(criteria.problemSolving) * weights.problemSolving +
    clampTen(criteria.clarity) * weights.clarity +
    clampTen(criteria.structure) * weights.structure;
  return Math.round(raw * 10) / 10; // 0.0 - 10.0 scale
}

export function scoreOutOfTenToPercent(score: number): number {
  return Math.round(Math.max(0, Math.min(10, score)) * 10);
}

export interface AnswerAggregateInput {
  score: number;
  criteria: CriterionScores;
  category: string;
  correctConcepts: string[];
  missingConcepts: string[];
}

export interface DeterministicAggregate {
  overallScore: number; // 0-10
  overallPercent: number; // 0-100
  technicalScore: number; // 0-10
  problemSolvingScore: number; // 0-10
  communicationScore: number; // 0-10
  topicScores: Array<{ topic: string; score: number; percent: number; questionCount: number }>;
  frequentGaps: string[];
  frequentStrengths: string[];
}

export function aggregateInterviewMetrics(
  answers: AnswerAggregateInput[]
): DeterministicAggregate {
  if (answers.length === 0) {
    return {
      overallScore: 0,
      overallPercent: 0,
      technicalScore: 0,
      problemSolvingScore: 0,
      communicationScore: 0,
      topicScores: [],
      frequentGaps: [],
      frequentStrengths: [],
    };
  }

  const avg = (values: number[]) =>
    Math.round((values.reduce((acc, v) => acc + v, 0) / values.length) * 10) / 10;

  const overallScore = avg(answers.map((a) => clampTen(a.score)));
  const technicalScore = avg(
    answers.map((a) => (clampTen(a.criteria.technicalCorrectness) + clampTen(a.criteria.conceptualDepth)) / 2)
  );
  const problemSolvingScore = avg(answers.map((a) => clampTen(a.criteria.problemSolving)));
  const communicationScore = avg(
    answers.map((a) => (clampTen(a.criteria.clarity) + clampTen(a.criteria.structure)) / 2)
  );

  const byTopic = new Map<string, number[]>();
  const gapCounts = new Map<string, number>();
  const strengthCounts = new Map<string, number>();

  for (const a of answers) {
    const topic = a.category.trim() || 'General';
    const existing = byTopic.get(topic) || [];
    existing.push(clampTen(a.score));
    byTopic.set(topic, existing);

    for (const gap of a.missingConcepts) {
      const normalized = gap.trim();
      if (normalized) gapCounts.set(normalized, (gapCounts.get(normalized) || 0) + 1);
    }
    for (const str of a.correctConcepts) {
      const normalized = str.trim();
      if (normalized) strengthCounts.set(normalized, (strengthCounts.get(normalized) || 0) + 1);
    }
  }

  const topicScores = Array.from(byTopic.entries())
    .map(([topic, scores]) => {
      const score = avg(scores);
      return {
        topic,
        score,
        percent: scoreOutOfTenToPercent(score),
        questionCount: scores.length,
      };
    })
    .sort((a, b) => b.score - a.score);

  const frequentGaps = Array.from(gapCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([concept]) => concept);

  const frequentStrengths = Array.from(strengthCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([concept]) => concept);

  return {
    overallScore,
    overallPercent: scoreOutOfTenToPercent(overallScore),
    technicalScore,
    problemSolvingScore,
    communicationScore,
    topicScores,
    frequentGaps,
    frequentStrengths,
  };
}

export function suggestNextDifficulty(
  currentDifficulty: 'Beginner' | 'Intermediate' | 'Advanced',
  overallScore: number
): 'Beginner' | 'Intermediate' | 'Advanced' {
  if (overallScore >= 8) {
    return currentDifficulty === 'Beginner' ? 'Intermediate' : 'Advanced';
  }
  if (overallScore < 5) {
    return currentDifficulty === 'Advanced' ? 'Intermediate' : 'Beginner';
  }
  return currentDifficulty;
}
