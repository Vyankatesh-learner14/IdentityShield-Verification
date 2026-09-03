import argon2 from 'argon2';
import { prisma } from '../config/prisma.js';
import { audit } from './audit.service.js';
import { notFound } from '../utils/http.js';
export const safeUser = (u: {id:string;name:string;email:string;role:any;status:any;createdAt:Date;updatedAt:Date}) => ({ id:u.id,name:u.name,email:u.email,role:u.role,status:u.status,createdAt:u.createdAt,updatedAt:u.updatedAt });
export async function authenticate(email:string,password:string) { const user=await prisma.user.findUnique({where:{email:email.toLowerCase()}}); if(!user || user.status!=='ACTIVE' || !(await argon2.verify(user.passwordHash,password))) return null; return user; }
export async function createUser(actorId:string,data:{name:string;email:string;password:string;role:'OFFICER'|'ADMIN'}) { const passwordHash=await argon2.hash(data.password); const user=await prisma.user.create({data:{name:data.name,email:data.email.toLowerCase(),passwordHash,role:data.role}}); await audit(actorId,'USER_CREATED','User',user.id,{role:user.role}); return safeUser(user); }
export async function updateUser(actorId:string,id:string,data:{name?:string;role?:'OFFICER'|'ADMIN';status?:'ACTIVE'|'DISABLED';password?:string}) { const {password,...rest}=data; const user=await prisma.user.update({where:{id},data:{...rest,...(password?{passwordHash:await argon2.hash(password)}:{})}}); await audit(actorId,data.role?'ROLE_CHANGED':'USER_UPDATED','User',id,{fields:Object.keys(data)}); if(data.status==='DISABLED') await audit(actorId,'ACCOUNT_DISABLED','User',id); return safeUser(user); }
export async function getUser(id:string){const u=await prisma.user.findUnique({where:{id}});if(!u)throw notFound('User not found');return safeUser(u);}
