import { Router } from 'express';
import multer from 'multer';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/async-handler.js';
import { requireAuth } from '../middleware/auth.js';
import * as c from '../controllers/verification.controller.js';

const uploadDir = path.resolve(
  process.cwd(),
  env.UPLOAD_DIR?.trim() || 'uploads'
);

mkdirSync(uploadDir, { recursive: true });

const allowedTypes = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const upload = multer({
  dest: uploadDir,
  limits: {
    files: 2,
    fileSize: 10 * 1024 * 1024,
    fields: 10,
  },
  fileFilter: (_req, file, cb) =>
    cb(null, allowedTypes.has(file.mimetype)),
});

export const verificationRouter = Router();

verificationRouter.use(requireAuth);

verificationRouter.post(
  '/',
  (req, res, next) => {
    upload.fields([
      { name: 'document', maxCount: 1 },
      { name: 'personPhoto', maxCount: 1 },
    ])(req, res, next);
  },
  asyncHandler(c.create)
);

verificationRouter.get('/', asyncHandler(c.list));

verificationRouter.get('/:id', asyncHandler(c.get));

verificationRouter.patch(
  '/:id/decision',
  asyncHandler(c.decision)
);

verificationRouter.post(
  '/:id/process',
  asyncHandler(c.process)
);

verificationRouter.get(
  '/:id/results',
  asyncHandler(c.results)
);