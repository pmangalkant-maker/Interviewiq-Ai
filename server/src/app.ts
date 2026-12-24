import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env, resolveConfiguredProvider } from './config/env.ts';
import { getStorageEngine } from './db/repository.ts';
import { authRouter } from './routes/authRoutes.ts';
import { userRouter } from './routes/userRoutes.ts';
import { interviewRouter } from './routes/interviewRoutes.ts';
import { analyticsRouter } from './routes/analyticsRoutes.ts';
import { adminRouter } from './routes/adminRoutes.ts';
import { generalApiLimiter } from './middleware/rateLimitMiddleware.ts';
import { errorMiddleware } from './middleware/errorMiddleware.ts';

export function createExpressApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  const allowedOrigins = [env.clientUrl, env.appUrl].filter(Boolean);
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (
          allowedOrigins.includes(origin) ||
          origin.includes('localhost') ||
          origin.includes('127.0.0.1') ||
          origin.endsWith('.run.app')
        ) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use('/api', generalApiLimiter);

  // Health endpoint — strictly non-sensitive metadata
  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      data: {
        status: 'ok',
        storage: getStorageEngine(),
        aiProvider: resolveConfiguredProvider(),
      },
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/users', userRouter);
  app.use('/api/interviews', interviewRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/admin', adminRouter);

  app.use('/api/*', (_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'API endpoint not found.' },
    });
  });

  app.use(errorMiddleware);
  return app;
}
