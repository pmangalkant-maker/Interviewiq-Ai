import path from 'path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { env } from './server/src/config/env.ts';
import { connectDatabase } from './server/src/config/db.ts';
import { createExpressApp } from './server/src/app.ts';

async function bootstrap() {
  await connectDatabase();
  const app = createExpressApp();

  if (env.nodeEnv !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(env.port, '0.0.0.0', () => {
    console.log(`[InterviewIQ AI] Server running on http://0.0.0.0:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[InterviewIQ AI] Fatal startup error:', err);
  process.exit(1);
});
