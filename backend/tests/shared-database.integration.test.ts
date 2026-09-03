import test from 'node:test';
import assert from 'node:assert/strict';
import argon2 from 'argon2';
import { createServer } from 'node:http';

const databaseUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;

test('shared PostgreSQL acceptance: Officer A creates, Officer B updates, Officer A sees update', async (t) => {
  if (!databaseUrl) throw new Error('Set TEST_DATABASE_URL (or DATABASE_URL) to a real PostgreSQL test database before running the integration test.');
  process.env.DATABASE_URL = databaseUrl;
  process.env.JWT_SECRET ||= 'test-secret-that-is-at-least-32-characters-long';
  process.env.CORS_ORIGIN ||= 'http://localhost:5173';
  process.env.PORT ||= '0';
  const { prisma } = await import('../src/config/prisma.js');
  const { app } = await import('../src/app.js');
  const password = 'IntegrationTest@123';
  const suffix = Date.now().toString();
  const aEmail = `officer-a-${suffix}@test.identityshield`;
  const bEmail = `officer-b-${suffix}@test.identityshield`;
  const hash = await argon2.hash(password);
  const a = await prisma.user.create({ data: { name: 'Integration Officer A', email: aEmail, passwordHash: hash, role: 'OFFICER' } });
  const b = await prisma.user.create({ data: { name: 'Integration Officer B', email: bEmail, passwordHash: hash, role: 'OFFICER' } });
  const http = createServer(app); await new Promise<void>(resolve => http.listen(0, resolve)); const port = (http.address() as any).port;
  const cookie = async (email: string) => { const r = await fetch(`http://127.0.0.1:${port}/api/auth/login`, { method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({email,password}) }); assert.equal(r.status,200); return r.headers.get('set-cookie')!.split(';')[0]; };
  const cookieA = await cookie(aEmail); const cookieB = await cookie(bEmail);
  const create = await fetch(`http://127.0.0.1:${port}/api/passports`, { method:'POST', headers:{'content-type':'application/json','cookie':cookieA}, body:JSON.stringify({passportNumber:`P001-${suffix}`,fullName:'Shared Database Test',nationality:'IND',issuingCountry:'IN'}) });
  assert.equal(create.status,201); const created:any=await create.json();
  assert.equal((await prisma.passport.findUnique({where:{id:created.id}}))?.passportNumber,`P001-${suffix}`);
  const seen = await fetch(`http://127.0.0.1:${port}/api/passports/${created.id}`, {headers:{cookie:cookieB}}); assert.equal(seen.status,200); assert.equal((await seen.json()).passportNumber,`P001-${suffix}`);
  const update = await fetch(`http://127.0.0.1:${port}/api/passports/${created.id}`, {method:'PUT',headers:{'content-type':'application/json','cookie':cookieB},body:JSON.stringify({fullName:'Updated By Officer B'})}); assert.equal(update.status,200);
  assert.equal((await prisma.passport.findUnique({where:{id:created.id}}))?.fullName,'Updated By Officer B');
  const final = await fetch(`http://127.0.0.1:${port}/api/passports/${created.id}`, {headers:{cookie:cookieA}}); assert.equal(final.status,200); assert.equal((await final.json()).fullName,'Updated By Officer B');
  await prisma.passport.delete({where:{id:created.id}}); await prisma.user.deleteMany({where:{id:{in:[a.id,b.id]}}}); http.close(); await prisma.$disconnect(); t.diagnostic('Shared central PostgreSQL flow passed.');
});
