import { Router } from 'express';
import { analyticsService } from '../services/analyticsService.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';
import { asyncHandler } from '../middleware/errorMiddleware.ts';

export const analyticsRouter = Router();

analyticsRouter.use(requireAuth);

analyticsRouter.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const overview = await analyticsService.getCandidateOverview(req.user!.id);
    res.json({ success: true, data: overview });
  })
);

analyticsRouter.get(
  '/progress',
  asyncHandler(async (req, res) => {
    const progress = await analyticsService.getCandidateProgress(req.user!.id);
    res.json({ success: true, data: progress });
  })
);

analyticsRouter.get(
  '/skills',
  asyncHandler(async (req, res) => {
    const skills = await analyticsService.getCandidateSkills(req.user!.id);
    res.json({ success: true, data: skills });
  })
);
