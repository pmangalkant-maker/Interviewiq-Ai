import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createExpressApp } from '../server/src/app.ts';
import { initializeRepository, repository } from '../server/src/db/repository.ts';

const app = createExpressApp();

describe('Auth, RBAC, and Interview Ownership API', () => {
  let tokenA = '';
  let userAId = '';
  let tokenB = '';
  let interviewAId = '';
  const suffix = Date.now().toString(36);

  beforeAll(async () => {
    await initializeRepository('local-persistent');

    const regA = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Candidate One',
        email: `candidate.one.${suffix}@example.com`,
        password: 'StrongPassword123',
        targetRole: 'Full Stack Developer',
      });
    expect(regA.status).toBe(201);
    tokenA = regA.body.data.token;
    userAId = regA.body.data.user.id;

    const regB = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Candidate Two',
        email: `candidate.two.${suffix}@example.com`,
        password: 'StrongPassword123',
        targetRole: 'Backend Developer',
      });
    expect(regB.status).toBe(201);
    tokenB = regB.body.data.token;

    // Seed a direct interview session owned by Candidate One
    const session = await repository.createInterview({
      userId: userAId,
      targetRole: 'Full Stack Developer',
      interviewType: 'Technical',
      difficulty: 'Intermediate',
      language: 'English',
      durationMinutes: 30,
      questionCount: 5,
      resumeBased: false,
      practiceFeedbackMode: false,
      status: 'report_generated',
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      elapsedSeconds: 600,
      overallScore: 7.4,
      currentQuestionNumber: 1,
      aiProvider: 'gemini',
    });
    interviewAId = session.id;

    await repository.upsertReport({
      interviewId: interviewAId,
      userId: userAId,
      overallScore: 7.4,
      overallPercent: 74,
      technicalScore: 7.5,
      problemSolvingScore: 7.2,
      communicationScore: 7.5,
      topicScores: [{ topic: 'APIs', score: 7.4, percent: 74, questionCount: 1 }],
      strengths: ['Clear HTTP status usage'],
      weakAreas: ['Missing idempotency detail'],
      topicGaps: ['Idempotency'],
      communicationFeedback: 'Direct and clear.',
      executiveSummary: 'Good foundational API explanation.',
      suggestedNextDifficulty: 'Intermediate',
      recommendedTopics: ['Idempotency keys'],
      improvementPlan: [{ day: 1, focus: 'APIs', action: 'Review idempotency', resourceHint: 'MDN' }],
      answerBreakdown: [],
      aiProvider: 'gemini',
      generatedAt: new Date().toISOString(),
    });
  });

  it('rejects unauthenticated access to protected endpoints', async () => {
    const res = await request(app).get('/api/interviews');
    expect(res.status).toBe(401);
  });

  it('allows owner to read their own interview and report', async () => {
    const sessionRes = await request(app)
      .get(`/api/interviews/${interviewAId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(sessionRes.status).toBe(200);

    const reportRes = await request(app)
      .get(`/api/interviews/${interviewAId}/report`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.data.report.overallScore).toBe(7.4);
  });

  it('blocks another user from reading someone else’s interview or report', async () => {
    const sessionRes = await request(app)
      .get(`/api/interviews/${interviewAId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(sessionRes.status).toBe(403);

    const reportRes = await request(app)
      .get(`/api/interviews/${interviewAId}/report`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(reportRes.status).toBe(403);
  });

  it('blocks completed interview from accepting new answers', async () => {
    const res = await request(app)
      .post(`/api/interviews/${interviewAId}/answer`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ questionId: 'any-id', answerText: 'Trying to submit late answer' });
    expect(res.status).toBe(409);
  });

  it('blocks candidate accounts from admin-only endpoints', async () => {
    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(403);
  });
});
