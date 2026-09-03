import { z } from 'zod';
import { badRequest } from './http.js';

export function uuidParam(value: string, field = 'id'): string {
  const parsed = z.string().uuid().safeParse(value);
  if (!parsed.success) throw badRequest(`Invalid ${field}`);
  return parsed.data;
}
