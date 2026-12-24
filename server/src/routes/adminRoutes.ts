import { Router } from 'express';
import { repository } from '../db/repository.ts';
import { analyticsService } from '../services/analyticsService.ts';
import { authService } from '../services/authService.ts';
import {
  claimAdminSchema,
  questionBankInputSchema,
  templateInputSchema,
} from '../validators/schemas.ts';
import {
  parseCookieHeader,
  requireAuth,
  requireRole,
  setAuthCookie,
} from '../middleware/authMiddleware.ts';
import { asyncHandler } from '../middleware/errorMiddleware.ts';
import { authLimiter } from '../middleware/rateLimitMiddleware.ts';
import { ApiError } from '../utils/ApiError.ts';
import { sanitizeUser } from '../types/domain.ts';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';

export const adminRouter = Router();

// Public bootstrap check so the UI can show an inline first-run admin claim form when appropriate
adminRouter.get(
  '/bootstrap-status',
  asyncHandler(async (_req, res) => {
    const status = await authService.getAdminBootstrapStatus();
    res.json({ success: true, data: status });
  })
);

adminRouter.post(
  '/claim',
  authLimiter,
  asyncHandler(async (req, res) => {
    const body = claimAdminSchema.parse(req.body);

    // Optional current user attachment if signed in
    let currentUser = undefined;
    let token: string | null = null;
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else {
      const cookies = parseCookieHeader(req.headers.cookie);
      token = cookies[env.cookieName] || null;
    }
    if (token) {
      try {
        const decoded = jwt.verify(token, env.jwtSecret) as { sub: string };
        const found = await repository.findUserById(decoded.sub);
        if (found) currentUser = sanitizeUser(found);
      } catch {
        // Ignore expired token during unauthenticated initial setup
      }
    }

    const result = await authService.claimAdmin(currentUser, body);
    setAuthCookie(res, result.token);
    res.json({ success: true, data: result });
  })
);

// All routes below require authenticated Admin role
adminRouter.use(requireAuth, requireRole('admin'));

adminRouter.get(
  '/users',
  asyncHandler(async (_req, res) => {
    const [users, interviews] = await Promise.all([
      repository.listUsers(),
      repository.listAllInterviews(),
    ]);
    const counts = new Map<string, number>();
    for (const i of interviews) {
      counts.set(i.userId, (counts.get(i.userId) || 0) + 1);
    }
    res.json({
      success: true,
      data: {
        users: users.map((u) => ({
          ...sanitizeUser(u),
          interviewCount: counts.get(u.id) || 0,
        })),
      },
    });
  })
);

adminRouter.get(
  '/analytics',
  asyncHandler(async (_req, res) => {
    const analytics = await analyticsService.getPlatformAnalytics();
    res.json({ success: true, data: analytics });
  })
);

// Question Bank CRUD
adminRouter.get(
  '/questions',
  asyncHandler(async (_req, res) => {
    const questions = await repository.listQuestionBank();
    res.json({ success: true, data: { questions } });
  })
);

adminRouter.post(
  '/questions',
  asyncHandler(async (req, res) => {
    const body = questionBankInputSchema.parse(req.body);
    const created = await repository.createQuestionBankItem(body);
    res.status(201).json({ success: true, data: { question: created } });
  })
);

adminRouter.patch(
  '/questions/:id',
  asyncHandler(async (req, res) => {
    const body = questionBankInputSchema.partial().parse(req.body);
    const updated = await repository.updateQuestionBankItem(req.params.id, body);
    if (!updated) throw new ApiError(404, 'Question not found.', 'NOT_FOUND');
    res.json({ success: true, data: { question: updated } });
  })
);

adminRouter.delete(
  '/questions/:id',
  asyncHandler(async (req, res) => {
    const deleted = await repository.deleteQuestionBankItem(req.params.id);
    if (!deleted) throw new ApiError(404, 'Question not found.', 'NOT_FOUND');
    res.json({ success: true, data: { deleted: true } });
  })
);

// Interview Templates CRUD
adminRouter.get(
  '/templates',
  asyncHandler(async (_req, res) => {
    const templates = await repository.listTemplates();
    res.json({ success: true, data: { templates } });
  })
);

adminRouter.post(
  '/templates',
  asyncHandler(async (req, res) => {
    const body = templateInputSchema.parse(req.body);
    const created = await repository.createTemplate(body);
    res.status(201).json({ success: true, data: { template: created } });
  })
);

adminRouter.patch(
  '/templates/:id',
  asyncHandler(async (req, res) => {
    const body = templateInputSchema.partial().parse(req.body);
    const updated = await repository.updateTemplate(req.params.id, body);
    if (!updated) throw new ApiError(404, 'Template not found.', 'NOT_FOUND');
    res.json({ success: true, data: { template: updated } });
  })
);

adminRouter.delete(
  '/templates/:id',
  asyncHandler(async (req, res) => {
    const deleted = await repository.deleteTemplate(req.params.id);
    if (!deleted) throw new ApiError(404, 'Template not found.', 'NOT_FOUND');
    res.json({ success: true, data: { deleted: true } });
  })
);
