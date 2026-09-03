import { Prisma, type PassportStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { audit } from './audit.service.js';
import { emitEvent } from '../sockets/io.js';

const dateValue = (v: string | null | undefined) => v ? new Date(`${v}T00:00:00.000Z`) : null;
const include = { creator: { select: { id: true, name: true, email: true, role: true } } } as const;
export async function listPassports(input: { page: number; pageSize: number; q?: string; sortBy: string; sortOrder: 'asc'|'desc'; status?: string }) {
  const where: Prisma.PassportWhereInput = {};
  if (input.status && ['ACTIVE','EXPIRED','REVOKED'].includes(input.status)) where.status = input.status as PassportStatus;
  if (input.q) { const q = input.q; where.OR = [{ passportNumber: { contains: q, mode: 'insensitive' } }, { fullName: { contains: q, mode: 'insensitive' } }, { nationality: { contains: q, mode: 'insensitive' } }]; }
  const orderBy = { [input.sortBy]: input.sortOrder } as Prisma.PassportOrderByWithRelationInput;
  const skip = (input.page - 1) * input.pageSize;
  const [items,total] = await prisma.$transaction([prisma.passport.findMany({ where, include, orderBy, skip, take: input.pageSize }), prisma.passport.count({ where })]);
  return { items, total, page: input.page, pageSize: input.pageSize, totalPages: Math.ceil(total / input.pageSize) };
}
export async function getPassport(id: string) { return prisma.passport.findUnique({ where: { id }, include }); }
export async function createPassport(userId: string, data: { passportNumber:string; fullName:string; dateOfBirth?:string|null; nationality?:string|null; issueDate?:string|null; expiryDate?:string|null; issuingCountry?:string|null; status?:PassportStatus }) {
  const passport = await prisma.passport.create({ data: { ...data, dateOfBirth: dateValue(data.dateOfBirth), issueDate: dateValue(data.issueDate), expiryDate: dateValue(data.expiryDate), createdBy: userId }, include });
  await audit(userId,'PASSPORT_CREATED','Passport',passport.id,{ passportNumber: passport.passportNumber }); emitEvent('passport.created',{id:passport.id,type:'passport.created',timestamp:new Date().toISOString()}); return passport;
}
export async function updatePassport(userId:string,id:string,data:Record<string,unknown>) {
  const clean = { ...data } as Record<string, unknown>; for (const key of ['dateOfBirth','issueDate','expiryDate']) if (key in clean) clean[key] = dateValue(clean[key] as string|null|undefined);
  const passport = await prisma.passport.update({ where:{id}, data:clean as Prisma.PassportUpdateInput, include });
  await audit(userId,'PASSPORT_UPDATED','Passport',id,{ changedFields:Object.keys(data) }); emitEvent('passport.updated',{id,type:'passport.updated',timestamp:new Date().toISOString()}); return passport;
}
export async function deletePassport(userId:string,id:string) { await prisma.passport.delete({where:{id}}); await audit(userId,'PASSPORT_DELETED','Passport',id); emitEvent('passport.updated',{id,type:'passport.updated',timestamp:new Date().toISOString(),deleted:true}); }
