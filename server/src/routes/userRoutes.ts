import { Router } from 'express';
import multer from 'multer';
import { repository } from '../db/repository.ts';
import { resumeService } from '../services/resumeService.ts';
import { updateProfileSchema } from '../validators/schemas.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';
import { asyncHandler } from '../middleware/errorMiddleware.ts';
import { ApiError } from '../utils/ApiError.ts';
import { sanitizeUser } from '../types/domain.ts';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExt = file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdfMime && !isPdfExt) {
      cb(new ApiError(400, 'Only PDF resumes are accepted.', 'INVALID_FILE_TYPE'));
      return;
    }
    cb(null, true);
  },
});

export const userRouter = Router();

userRouter.get(
  '/profile',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await repository.findUserById(req.user!.id);
    if (!user) throw new ApiError(404, 'User not found.', 'NOT_FOUND');
    res.json({ success: true, data: { user: sanitizeUser(user) } });
  })
);

userRouter.patch(
  '/profile',
  requireAuth,
  asyncHandler(async (req, res) => {
    const patch = updateProfileSchema.parse(req.body);
    const updated = await repository.updateUser(req.user!.id, patch);
    if (!updated) throw new ApiError(404, 'User not found.', 'NOT_FOUND');
    res.json({ success: true, data: { user: sanitizeUser(updated) } });
  })
);

userRouter.post(
  '/resume',
  requireAuth,
  upload.single('resume'),
  asyncHandler(async (req, res) => {
    const consent = req.body?.consent === 'true' || req.body?.consent === true;
    if (!consent) {
      throw new ApiError(
        400,
        'Please confirm consent to store extracted resume text for interview personalization.',
        'CONSENT_REQUIRED'
      );
    }
    if (!req.file) {
      throw new ApiError(400, 'Attach a PDF resume file.', 'FILE_REQUIRED');
    }

    const summary = await resumeService.parsePdfBuffer(req.file.buffer, req.file.originalname);
    const updated = await repository.updateUser(req.user!.id, {
      resume: summary,
      resumeConsent: true,
    });
    if (!updated) throw new ApiError(404, 'User not found.', 'NOT_FOUND');
    res.json({ success: true, data: { user: sanitizeUser(updated), resume: sanitizeUser(updated).resumeSummary } });
  })
);

userRouter.delete(
  '/resume',
  requireAuth,
  asyncHandler(async (req, res) => {
    const updated = await repository.updateUser(req.user!.id, {
      resume: null,
      resumeConsent: false,
    });
    if (!updated) throw new ApiError(404, 'User not found.', 'NOT_FOUND');
    res.json({ success: true, data: { user: sanitizeUser(updated) } });
  })
);

userRouter.delete(
  '/data',
  requireAuth,
  asyncHandler(async (req, res) => {
    await repository.deleteAllUserData(req.user!.id);
    const updated = await repository.findUserById(req.user!.id);
    res.json({
      success: true,
      data: {
        message: 'All interview sessions, answers, reports, and resume data have been deleted.',
        user: updated ? sanitizeUser(updated) : null,
      },
    });
  })
);
