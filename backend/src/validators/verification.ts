import { z } from 'zod';
export const verificationSchema = z.object({ passportId: z.string().uuid().optional().nullable() });
export const listSchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20), q: z.string().trim().max(100).optional(), sortBy: z.enum(['createdAt','fullName','passportNumber','nationality','updatedAt']).default('createdAt'), sortOrder: z.enum(['asc','desc']).default('desc'), status: z.string().optional() });
