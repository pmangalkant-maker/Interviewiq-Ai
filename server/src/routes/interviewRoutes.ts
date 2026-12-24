import { Router } from 'express';
import { interviewService } from '../services/interviewService.ts';
import { repository } from '../db/repository.ts';
import {
  startInterviewSchema,
  submitAnswerSchema,
  updateSessionStateSchema,
} from '../validators/schemas.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';
import { asyncHandler } from '../middleware/errorMiddleware.ts';
import { aiLimiter } from '../middleware/rateLimitMiddleware.ts';

export const interviewRouter = Router();

// Public-to-authenticated catalog of curated templates
interviewRouter.get(
  '/templates',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const templates = await repository.listTemplates();
    res.json({ success: true, data: { templates } });
  })
);

interviewRouter.post(
  '/start',
  requireAuth,
  aiLimiter,
  asyncHandler(async (req, res) => {
    const body = startInterviewSchema.parse(req.body);
    const result = await interviewService.startInterview(req.user!.id, body);
    res.status(201).json({ success: true, data: result });
  })
);

interviewRouter.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const interviews = await interviewService.listUserInterviews(req.user!.id);
    res.json({ success: true, data: { interviews } });
  })
);

interviewRouter.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const state = await interviewService.getSessionState(req.params.id, req.user!.id);
    res.json({ success: true, data: state });
  })
);

interviewRouter.post(
  '/:id/answer',
  requireAuth,
  aiLimiter,
  asyncHandler(async (req, res) => {
    const body = submitAnswerSchema.parse(req.body);
    const result = await interviewService.submitAnswer(req.params.id, req.user!.id, body);
    res.json({ success: true, data: result });
  })
);

interviewRouter.post(
  '/:id/next-question',
  requireAuth,
  aiLimiter,
  asyncHandler(async (req, res) => {
    const result = await interviewService.generateNextQuestion(req.params.id, req.user!.id);
    res.json({ success: true, data: result });
  })
);

interviewRouter.patch(
  '/:id/state',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = updateSessionStateSchema.parse(req.body);
    const interview = await interviewService.updateSessionState(
      req.params.id,
      req.user!.id,
      body.action,
      body.elapsedSeconds
    );
    res.json({ success: true, data: { interview } });
  })
);

interviewRouter.post(
  '/:id/complete',
  requireAuth,
  aiLimiter,
  asyncHandler(async (req, res) => {
    const elapsedSeconds =
      typeof req.body?.elapsedSeconds === 'number' ? req.body.elapsedSeconds : undefined;
    const result = await interviewService.completeInterview(
      req.params.id,
      req.user!.id,
      elapsedSeconds
    );
    res.json({ success: true, data: result });
  })
);

interviewRouter.get(
  '/:id/report',
  requireAuth,
  asyncHandler(async (req, res) => {
    const result = await interviewService.getReport(req.params.id, req.user!.id);
    res.json({ success: true, data: result });
  })
);

interviewRouter.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    await interviewService.deleteInterview(req.params.id, req.user!.id);
    res.json({ success: true, data: { message: 'Interview deleted.' } });
  })
);
