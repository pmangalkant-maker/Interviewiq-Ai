import { describe, expect, it } from 'vitest';
import {
  aggregateInterviewMetrics,
  computeWeightedAnswerScore,
  suggestNextDifficulty,
} from '../server/src/utils/scoring.ts';

describe('Scoring rubric engine', () => {
  it('computes weighted Technical score accurately', () => {
    const score = computeWeightedAnswerScore(
      {
        technicalCorrectness: 8,
        conceptualDepth: 7,
        problemSolving: 6,
        clarity: 9,
        structure: 8,
      },
      'Technical'
    );
    // 8*0.4 + 7*0.2 + 6*0.2 + 9*0.1 + 8*0.1 = 3.2 + 1.4 + 1.2 + 0.9 + 0.8 = 7.5
    expect(score).toBe(7.5);
  });

  it('weights communication/structure higher for Behavioral rounds', () => {
    const technicalWeighted = computeWeightedAnswerScore(
      {
        technicalCorrectness: 3,
        conceptualDepth: 5,
        problemSolving: 6,
        clarity: 9,
        structure: 9,
      },
      'Technical'
    );
    const behavioralWeighted = computeWeightedAnswerScore(
      {
        technicalCorrectness: 3,
        conceptualDepth: 5,
        problemSolving: 6,
        clarity: 9,
        structure: 9,
      },
      'Behavioral'
    );
    expect(behavioralWeighted).toBeGreaterThan(technicalWeighted);
  });

  it('aggregates topic scores and recurring gaps deterministically', () => {
    const agg = aggregateInterviewMetrics([
      {
        score: 8,
        criteria: {
          technicalCorrectness: 8,
          conceptualDepth: 8,
          problemSolving: 8,
          clarity: 8,
          structure: 8,
        },
        category: 'Node.js',
        correctConcepts: ['Event loop'],
        missingConcepts: ['Microtask queue'],
      },
      {
        score: 6,
        criteria: {
          technicalCorrectness: 6,
          conceptualDepth: 6,
          problemSolving: 6,
          clarity: 7,
          structure: 7,
        },
        category: 'Node.js',
        correctConcepts: ['Async I/O'],
        missingConcepts: ['Microtask queue', 'Starvation'],
      },
    ]);

    expect(agg.overallScore).toBe(7);
    expect(agg.overallPercent).toBe(70);
    expect(agg.topicScores[0].topic).toBe('Node.js');
    expect(agg.topicScores[0].score).toBe(7);
    expect(agg.frequentGaps[0]).toBe('Microtask queue');
  });

  it('suggests next difficulty properly', () => {
    expect(suggestNextDifficulty('Beginner', 8.4)).toBe('Intermediate');
    expect(suggestNextDifficulty('Intermediate', 8.5)).toBe('Advanced');
    expect(suggestNextDifficulty('Advanced', 4.2)).toBe('Intermediate');
    expect(suggestNextDifficulty('Intermediate', 6.5)).toBe('Intermediate');
  });
});
