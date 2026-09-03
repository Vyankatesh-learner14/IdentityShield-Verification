import 'dotenv/config'; import argon2 from 'argon2'; import { PrismaClient } from '@prisma/client';
const prisma=new PrismaClient();
async function main(){
 const passwordHash=await argon2.hash('IdentityShield@123');
 const admin=await prisma.user.upsert({where:{email:'admin.demo@identityshield.local'},update:{},create:{name:'Demo Administrator',email:'admin.demo@identityshield.local',passwordHash,role:'ADMIN'}});
 const officerA=await prisma.user.upsert({where:{email:'officer.a@identityshield.local'},update:{},create:{name:'Demo Officer A',email:'officer.a@identityshield.local',passwordHash,role:'OFFICER'}});
 const officerB=await prisma.user.upsert({where:{email:'officer.b@identityshield.local'},update:{},create:{name:'Demo Officer B',email:'officer.b@identityshield.local',passwordHash,role:'OFFICER'}});
 const demos=[['DEMO-P001','Aarav Sharma','IND','IN'],['DEMO-P002','Maya Patel','IND','IN'],['DEMO-P003','Daniel Smith','USA','US']];
 for(const [passportNumber,fullName,nationality,issuingCountry] of demos) await prisma.passport.upsert({where:{passportNumber},update:{},create:{passportNumber,fullName,nationality,issuingCountry,createdBy:officerA.id}});
 console.log({admin:admin.email,officers:[officerA.email,officerB.email],password:'IdentityShield@123'});
}
main().finally(()=>prisma.$disconnect());
