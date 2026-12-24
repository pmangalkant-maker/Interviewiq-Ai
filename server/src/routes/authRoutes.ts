import { Router } from 'express';
import { authService } from '../services/authService.ts';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/schemas.ts';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
} from '../middleware/authMiddleware.ts';
import { asyncHandler } from '../middleware/errorMiddleware.ts';
import { authLimiter } from '../middleware/rateLimitMiddleware.ts';

export const authRouter = Router();

authRouter.post(
  '/register',
  authLimiter,
  asyncHandler(async (req, res) => {
    const body = registerSchema.parse(req.body);
    const { user, token } = await authService.register(body);
    setAuthCookie(res, token);
    res.status(201).json({ success: true, data: { user, token } });
  })
);

authRouter.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);
    const { user, token } = await authService.login(body);
    setAuthCookie(res, token);
    res.json({ success: true, data: { user, token } });
  })
);

authRouter.post(
  '/logout',
  asyncHandler(async (_req, res) => {
    clearAuthCookie(res);
    res.json({ success: true, data: { message: 'Signed out successfully.' } });
  })
);

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ success: true, data: { user: req.user } });
  })
);

authRouter.post(
  '/forgot-password',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email } = forgotPasswordSchema.parse(req.body);
    const result = await authService.requestPasswordReset(email);
    res.json({ success: true, data: result });
  })
);

authRouter.post(
  '/reset-password',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { token, newPassword } = resetPasswordSchema.parse(req.body);
    await authService.resetPassword(token, newPassword);
    res.json({ success: true, data: { message: 'Password updated. You can now sign in.' } });
  })
);

authRouter.post(
  '/change-password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    await authService.changePassword(req.user!.id, currentPassword, newPassword);
    res.json({ success: true, data: { message: 'Password changed successfully.' } });
  })
);
