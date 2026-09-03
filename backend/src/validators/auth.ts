import { z } from 'zod';
export const loginSchema = z.object({ email: z.string().email().max(254), password: z.string().min(8).max(200) });
export const userCreateSchema = z.object({ name: z.string().trim().min(2).max(120), email: z.string().email().max(254), password: z.string().min(8).max(200), role: z.enum(['OFFICER','ADMIN']).default('OFFICER') });
export const userUpdateSchema = z.object({ name: z.string().trim().min(2).max(120).optional(), role: z.enum(['OFFICER','ADMIN']).optional(), status: z.enum(['ACTIVE','DISABLED']).optional(), password: z.string().min(8).max(200).optional() }).refine(v => Object.keys(v).length > 0);
