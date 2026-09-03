import { z } from 'zod';
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD').refine(v => { const d = new Date(`${v}T00:00:00.000Z`); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10) === v; }, 'Invalid calendar date').optional().nullable();
export const passportCreateSchema = z.object({ passportNumber: z.string().trim().min(3).max(32), fullName: z.string().trim().min(2).max(200), dateOfBirth: date, nationality: z.string().trim().max(100).optional().nullable(), issueDate: date, expiryDate: date, issuingCountry: z.string().trim().max(100).optional().nullable(), status: z.enum(['ACTIVE','EXPIRED','REVOKED']).optional() });
export const passportUpdateSchema = passportCreateSchema.partial().refine(v => Object.keys(v).length > 0);
