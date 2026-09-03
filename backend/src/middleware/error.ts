import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../utils/http.js';
import multer from 'multer';
export const notFoundMiddleware: RequestHandler = (_req, res) => res.status(404).json({ message: 'Route not found' });
export const errorMiddleware: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) return res.status(400).json({ message: 'Validation failed', details: err.flatten() });
  if (err instanceof SyntaxError && 'body' in err) return res.status(400).json({ message: 'Invalid JSON request body.' });
  if (err instanceof multer.MulterError) {
    const messages: Record<string, string> = { LIMIT_FILE_SIZE: 'Uploaded file exceeds the 10 MB limit.', LIMIT_FILE_COUNT: 'Too many files uploaded.', LIMIT_UNEXPECTED_FILE: 'Unexpected upload field.' };
    return res.status(400).json({ message: messages[err.code] ?? 'Invalid file upload.' });
  }
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message, ...(err.details ? { details: err.details } : {}) });
  if (typeof (err as { status?: unknown })?.status === 'number') return res.status(Number((err as {status:number}).status)).json({ message: err instanceof Error ? err.message : 'Request failed' });
  if ((err as { code?: string })?.code === 'P2002') return res.status(409).json({ message: 'A record with that unique value already exists.' });
  if ((err as { code?: string })?.code === 'P2025') return res.status(404).json({ message: 'Resource not found' });
  console.error(err);
  return res.status(500).json({ message: 'Internal server error' });
};
