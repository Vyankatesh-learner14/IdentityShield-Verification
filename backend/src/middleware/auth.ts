import type { RequestHandler } from 'express';
import { prisma } from '../config/prisma.js';
import { verifyToken } from '../auth/jwt.js';
import { forbidden, unauthorized } from '../utils/http.js';

function tokenFromRequest(req: Parameters<RequestHandler>[0]) {
  const header = req.header('authorization');
  if (header?.startsWith('Bearer ')) return header.slice(7);
  const cookie = req.header('cookie')?.split(';').map(v => v.trim()).find(v => v.startsWith('identityshield_session='));
  return cookie?.split('=')[1];
}

export const requireAuth: RequestHandler = async (req, _res, next) => {
  try {
    const token = tokenFromRequest(req);
    if (!token) throw unauthorized();
    const payload = verifyToken(token);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || user.status !== 'ACTIVE') throw unauthorized('Account is disabled or no longer exists');
    req.user = { id: user.id, role: user.role, email: user.email, name: user.name };
    next();
  } catch (error) { next(error instanceof Error && error.name === 'JsonWebTokenError' ? unauthorized('Invalid or expired session') : error); }
};

export const requireRole = (...roles: Array<'OFFICER' | 'ADMIN'>): RequestHandler => (req, _res, next) => {
  if (!req.user) return next(unauthorized());
  if (!roles.includes(req.user.role)) return next(forbidden());
  next();
};
