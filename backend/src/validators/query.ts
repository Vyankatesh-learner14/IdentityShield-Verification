import { z } from 'zod';

export const passportListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(100).optional(),
  sortBy: z.enum(['createdAt','fullName','passportNumber','nationality','updatedAt']).default('createdAt'),
  sortOrder: z.enum(['asc','desc']).default('desc'),
  status: z.enum(['ACTIVE','EXPIRED','REVOKED']).optional(),
});

export const verificationListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['PENDING','PROCESSING','COMPLETED','FAILED']).optional(),
});

export const adminListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
  q: z.string().trim().max(100).optional(),
});
