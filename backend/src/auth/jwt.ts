import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const COOKIE_NAME = 'identityshield_session';
export const createToken = (user: { id: string; role: string; email: string }) => jwt.sign({ sub: user.id, role: user.role, email: user.email }, env.JWT_SECRET, { expiresIn: '8h', issuer: 'identityshield' });
export const verifyToken = (token: string) => jwt.verify(token, env.JWT_SECRET, { issuer: 'identityshield' }) as { sub: string; role: string; email: string };
export const authCookie = COOKIE_NAME;
export const cookieOptions = `HttpOnly; Path=/; Max-Age=${8 * 60 * 60}; SameSite=Lax${env.NODE_ENV === 'production' ? '; Secure' : ''}`;
export const clearCookieOptions = `HttpOnly; Path=/; Max-Age=0; SameSite=Lax${env.NODE_ENV === 'production' ? '; Secure' : ''}`;
