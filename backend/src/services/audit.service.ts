import { prisma } from '../config/prisma.js';
export async function audit(userId: string | undefined, action: string, resourceType: string, resourceId?: string, metadata?: unknown) {
  return prisma.auditLog.create({ data: { userId, action, resourceType, resourceId, metadata: metadata as never } });
}
