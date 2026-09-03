import { prisma } from '../config/prisma.js';
import { storageProvider } from '../storage/storage.js';
import { audit } from './audit.service.js';
import { emitEvent } from '../sockets/io.js';

export async function createVerification(userId:string, passportId:string|null, files:Array<{path:string;filename:string;mimetype:string;size:number;documentType:string}>) {
  const passport = passportId ? await prisma.passport.findUnique({where:{id:passportId}}) : null;
  if (passportId && !passport) throw Object.assign(new Error('Passport not found'),{status:404});
  const request = await prisma.verificationRequest.create({data:{passportId,officerId:userId,status:'PENDING'}});
  const storedKeys:string[] = [];
  try {
    for(const file of files){
      const stored=await storageProvider.save(file.path,file.filename,request.id);
      storedKeys.push(stored.storageKey);
      await prisma.document.create({data:{passportId,verificationRequestId:request.id,documentType:file.documentType,originalFilename:file.filename,mimeType:file.mimetype,fileSize:file.size,fileHash:stored.fileHash,storageProvider:stored.storageProvider,storageKey:stored.storageKey,processingStatus:'PENDING'}});
    }
    await audit(userId,'VERIFICATION_CREATED','VerificationRequest',request.id,{passportId,documentCount:files.length});
    emitEvent('verification.created',{id:request.id,type:'verification.created',timestamp:new Date().toISOString()});
    return prisma.verificationRequest.findUnique({where:{id:request.id},include:{documents:true}});
  } catch (error) {
    await Promise.allSettled(storedKeys.map(key => storageProvider.remove(key)));
    await prisma.verificationRequest.delete({where:{id:request.id}}).catch(()=>undefined);
    throw error;
  }
}
export async function listVerifications(userId:string,role:string,page:number,pageSize:number,status?:string){const where:any=role==='ADMIN'?(status?{status}:{ }):{officerId:userId,...(status?{status}:{})};const [items,total]=await prisma.$transaction([prisma.verificationRequest.findMany({where,include:{passport:true,documents:true,extractedIdentityData:true,results:true,fraudIndicators:true},orderBy:{createdAt:'desc'},skip:(page-1)*pageSize,take:pageSize}),prisma.verificationRequest.count({where})]);return {items,total,page,pageSize,totalPages:Math.ceil(total/pageSize)};}
export async function getVerification(id:string,userId:string,role:string){return prisma.verificationRequest.findFirst({where:{id,...(role==='ADMIN'?{}:{officerId:userId})},include:{passport:true,documents:true,extractedIdentityData:true,results:true,fraudIndicators:true}});}
export async function getResults(id:string,userId:string,role:string){const v=await getVerification(id,userId,role); if(!v) return null; return {results:v.results,fraudIndicators:v.fraudIndicators};}

export async function setDecision(id: string, userId: string, role: string, decision: 'CLEAR'|'REVIEW'|'REJECTED') {
  const existing = await prisma.verificationRequest.findFirst({
    where: { id, ...(role === 'ADMIN' ? {} : { officerId: userId }) },
    select: { id: true, decision: true },
  });
  if (!existing) throw Object.assign(new Error('Verification not found'), { status: 404 });
  await prisma.verificationRequest.update({ where: { id }, data: { decision } });
  await audit(userId, 'VERIFICATION_DECISION_UPDATED', 'VerificationRequest', id, { decision });
  emitEvent('verification.updated', { id, type: 'verification.updated', timestamp: new Date().toISOString() });
  return getVerification(id, userId, role);
}


const CHECKS = [
  'OCR extraction',
  'Document validation',
  'Tampering analysis',
  'Metadata analysis',
  'Security marks',
  'Face verification',
  'Identity search',
  'Identity database',
  'Watchlist / validity',
  'Risk engine',
] as const;

type DemoAnalysis = {
  ocrConfidence?: number;
  extractedFields?: { name?: string; passportNumber?: string; nationality?: string; dateOfBirth?: string; issueDate?: string; expiryDate?: string; mrz?: string[] };
  validation?: { status?: string; checks?: Array<{ name?: string; status?: string; detail?: string }> };
  metadata?: { anomaly?: boolean; detail?: string; software?: string; dimensions?: string; fileType?: string };
  faceVerification?: { provided?: boolean; similarity?: number; status?: string; detail?: string };
  identityLinks?: Array<{ identityId?: number; personName?: string; passportNumber?: string; similarity?: number; reason?: string }>;
  securityMark?: { status?: string; similarity?: number; detail?: string };
  watchlist?: { status?: string; detail?: string; reason?: string };
  databaseLookup?: { found?: boolean; status?: string; recordId?: number | null; detail?: string };
  riskScore?: number;
  riskLevel?: string;
  riskFactors?: string[];
  tamperRisk?: number;
  matchConfidence?: number;
  documentHash?: string;
};

function resultStatus(value: string | undefined): 'PASS'|'FAIL'|'REVIEW' {
  const v = String(value || '').toLowerCase();
  if (['pass','passed','clear','match','consistent'].includes(v)) return 'PASS';
  if (['fail','failed','mismatch','blacklisted','conflict','suspicious'].includes(v)) return 'FAIL';
  return 'REVIEW';
}

export async function processDemoVerification(id: string, userId: string, role: string, analysis: DemoAnalysis) {
  const existing = await prisma.verificationRequest.findFirst({
    where: { id, ...(role === 'ADMIN' ? {} : { officerId: userId }) },
    select: { id: true },
  });
  if (!existing) throw Object.assign(new Error('Verification not found'), { status: 404 });

  const extracted = analysis.extractedFields || {};
  const validationStatus = resultStatus(analysis.validation?.status);
  const metadataStatus = analysis.metadata?.anomaly ? 'FAIL' : 'PASS';
  const faceStatus = analysis.faceVerification?.provided ? resultStatus(analysis.faceVerification.status) : 'REVIEW';
  const identityStatus = analysis.identityLinks?.length ? 'FAIL' : 'PASS';
  const dbStatus = resultStatus(analysis.databaseLookup?.status);
  const watchStatus = resultStatus(analysis.watchlist?.status);
  const securityStatus = resultStatus(analysis.securityMark?.status);
  const tamper = Number(analysis.tamperRisk ?? 0);
  const ocr = Number(analysis.ocrConfidence ?? 0);
  const riskScore = Math.round(Number(analysis.riskScore ?? 0));
  const riskLevel = String(analysis.riskLevel || (riskScore >= 61 ? 'High' : riskScore >= 31 ? 'Medium' : 'Low')).toUpperCase();

  const details: Record<string, { status:'PASS'|'FAIL'|'REVIEW'; confidence:number; score:number; explanation:string }> = {
    'OCR extraction': { status: ocr >= 60 ? 'PASS' : 'REVIEW', confidence: ocr, score: ocr, explanation: `OCR confidence ${ocr.toFixed(1)}%. Passport fields and MRZ were processed by the prototype OCR pipeline.` },
    'Document validation': { status: validationStatus, confidence: 100, score: validationStatus === 'PASS' ? 100 : validationStatus === 'REVIEW' ? 55 : 20, explanation: analysis.validation?.checks?.map(c => `${c.name}: ${c.status}. ${c.detail || ''}`).join(' | ') || 'Document rules were evaluated.' },
    'Tampering analysis': { status: tamper >= 60 ? 'FAIL' : tamper >= 30 ? 'REVIEW' : 'PASS', confidence: 100, score: Math.max(0, 100 - tamper), explanation: `Prototype visual-forensics tamper risk: ${tamper}/100.` },
    'Metadata analysis': { status: metadataStatus as 'PASS'|'FAIL'|'REVIEW', confidence: 100, score: metadataStatus === 'PASS' ? 100 : 45, explanation: analysis.metadata?.detail || 'Image metadata was inspected for editing-software indicators.' },
    'Security marks': { status: securityStatus, confidence: Number(analysis.securityMark?.similarity ?? 0), score: Number(analysis.securityMark?.similarity ?? 0), explanation: analysis.securityMark?.detail || 'Security-mark region was compared with the authenticated reference.' },
    'Face verification': { status: faceStatus, confidence: Number(analysis.faceVerification?.similarity ?? 0), score: Number(analysis.faceVerification?.similarity ?? 0), explanation: analysis.faceVerification?.detail || 'Traveller portrait comparison was evaluated.' },
    'Identity search': { status: identityStatus, confidence: 100, score: analysis.identityLinks?.length ? 30 : 100, explanation: analysis.identityLinks?.length ? `Possible multiple identity link detected (${analysis.identityLinks.length} linked record(s)).` : 'No additional high-similarity identity link was detected.' },
    'Identity database': { status: dbStatus, confidence: 100, score: dbStatus === 'PASS' ? 100 : dbStatus === 'FAIL' ? 25 : 50, explanation: analysis.databaseLookup?.detail || 'Passport identity was checked against the supplied reference dataset.' },
    'Watchlist / validity': { status: watchStatus, confidence: 100, score: watchStatus === 'PASS' ? 100 : watchStatus === 'FAIL' ? 20 : 55, explanation: analysis.watchlist?.reason ? `${analysis.watchlist.detail} ${analysis.watchlist.reason}` : (analysis.watchlist?.detail || 'Validity and simulated watchlist checks were evaluated.') },
    'Risk engine': { status: riskScore >= 61 ? 'FAIL' : riskScore >= 31 ? 'REVIEW' : 'PASS', confidence: 100, score: 100 - riskScore, explanation: `Final prototype risk score ${riskScore}/100 (${riskLevel}). ${analysis.riskFactors?.join(' ') || 'No major anomaly detected.'}` },
  };

  const status = riskScore >= 61 ? 'FAILED' : 'COMPLETED';
  const decision = riskScore >= 61 ? 'REJECTED' : riskScore >= 31 ? 'REVIEW' : 'CLEAR';

  // Keep each database write as an independent PostgreSQL operation.
  // This avoids Prisma interactive-transaction expiry on hosted databases
  // while keeping PostgreSQL as the single source of truth.
  await prisma.verificationResult.deleteMany({ where: { verificationRequestId: id } });
  await prisma.fraudIndicator.deleteMany({ where: { verificationRequestId: id } });

  for (const check of CHECKS) {
    const d = details[check];
    await prisma.verificationResult.create({
      data: {
        verificationRequestId: id,
        checkType: check,
        status: d.status,
        confidence: d.confidence,
        score: d.score,
        explanation: d.explanation,
      },
    });
  }

  await prisma.extractedIdentityData.upsert({
    where: { verificationRequestId: id },
    create: {
      verificationRequestId: id,
      passportNumber: extracted.passportNumber || null,
      fullName: extracted.name || null,
      dateOfBirth: extracted.dateOfBirth ? new Date(extracted.dateOfBirth) : null,
      nationality: extracted.nationality || null,
      issueDate: extracted.issueDate ? new Date(extracted.issueDate) : null,
      expiryDate: extracted.expiryDate ? new Date(extracted.expiryDate) : null,
      issuingAuthority: null,
      extractionConfidence: ocr,
    },
    update: {
      passportNumber: extracted.passportNumber || null,
      fullName: extracted.name || null,
      dateOfBirth: extracted.dateOfBirth ? new Date(extracted.dateOfBirth) : null,
      nationality: extracted.nationality || null,
      issueDate: extracted.issueDate ? extracted.issueDate ? new Date(extracted.issueDate) : null : null,
      expiryDate: extracted.expiryDate ? extracted.expiryDate ? new Date(extracted.expiryDate) : null : null,
      extractionConfidence: ocr,
    },
  });

  for (const factor of analysis.riskFactors || []) {
    await prisma.fraudIndicator.create({
      data: {
        verificationRequestId: id,
        type: 'RISK_FACTOR',
        severity: riskScore >= 61 ? 'HIGH' : 'MEDIUM',
        description: factor,
      },
    });
  }

  await prisma.verificationRequest.update({
    where: { id },
    data: {
      status,
      riskScore,
      riskLevel,
      decision,
      completedAt: new Date(),
      analysis: analysis as any,
    },
  });

  await prisma.document.updateMany({
    where: { verificationRequestId: id },
    data: {
      processingStatus: status === 'COMPLETED' ? 'COMPLETED' : 'FAILED',
    },
  });

  await audit(userId, 'VERIFICATION_PROCESSED', 'VerificationRequest', id, { riskScore, riskLevel, decision, engine: 'IdentityShield Prototype Screening Engine' });
  emitEvent('verification.updated', { id, type:'verification.updated', timestamp:new Date().toISOString() });
  return getVerification(id, userId, role);
}
