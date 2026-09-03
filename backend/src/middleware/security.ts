import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import type { Express } from 'express';
import { env } from '../config/env.js';
export function applySecurity(app: Express) {
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN.split(',').map(s => s.trim()), credentials: true, methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'] }));
  app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));
  app.use((req, res, next) => { if (req.path.startsWith('/api/verifications')) return next(); return next(); });
}
