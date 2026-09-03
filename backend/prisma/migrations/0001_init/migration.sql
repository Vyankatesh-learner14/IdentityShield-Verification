CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE "Role" AS ENUM ('OFFICER', 'ADMIN');
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'DISABLED');
CREATE TYPE "PassportStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'REVOKED');
CREATE TYPE "ProcessingStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');
CREATE TYPE "VerificationDecision" AS ENUM ('PENDING', 'CLEAR', 'REVIEW', 'REJECTED');
CREATE TYPE "ResultStatus" AS ENUM ('PENDING', 'PASS', 'FAIL', 'REVIEW');

CREATE TABLE "User" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "name" TEXT NOT NULL, "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL, "role" "Role" NOT NULL DEFAULT 'OFFICER', "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "User_status_idx" ON "User"("status"); CREATE INDEX "User_role_idx" ON "User"("role");

CREATE TABLE "Passport" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "passportNumber" TEXT NOT NULL, "fullName" TEXT NOT NULL,
  "dateOfBirth" DATE, "nationality" TEXT, "issueDate" DATE, "expiryDate" DATE, "issuingCountry" TEXT,
  "status" "PassportStatus" NOT NULL DEFAULT 'ACTIVE', "createdBy" UUID NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Passport_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Passport_passportNumber_key" ON "Passport"("passportNumber");
CREATE INDEX "Passport_fullName_idx" ON "Passport"("fullName"); CREATE INDEX "Passport_nationality_idx" ON "Passport"("nationality");
CREATE INDEX "Passport_createdBy_idx" ON "Passport"("createdBy"); CREATE INDEX "Passport_createdAt_idx" ON "Passport"("createdAt");
ALTER TABLE "Passport" ADD CONSTRAINT "Passport_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "VerificationRequest" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "passportId" UUID, "officerId" UUID NOT NULL,
  "status" "ProcessingStatus" NOT NULL DEFAULT 'PENDING', "riskScore" DOUBLE PRECISION, "riskLevel" TEXT,
  "decision" "VerificationDecision" NOT NULL DEFAULT 'PENDING', "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, "completedAt" TIMESTAMPTZ,
  CONSTRAINT "VerificationRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "VerificationRequest_officerId_idx" ON "VerificationRequest"("officerId"); CREATE INDEX "VerificationRequest_passportId_idx" ON "VerificationRequest"("passportId");
CREATE INDEX "VerificationRequest_status_idx" ON "VerificationRequest"("status"); CREATE INDEX "VerificationRequest_createdAt_idx" ON "VerificationRequest"("createdAt");
ALTER TABLE "VerificationRequest" ADD CONSTRAINT "VerificationRequest_passportId_fkey" FOREIGN KEY ("passportId") REFERENCES "Passport"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "VerificationRequest" ADD CONSTRAINT "VerificationRequest_officerId_fkey" FOREIGN KEY ("officerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "Document" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "passportId" UUID, "verificationRequestId" UUID, "documentType" TEXT NOT NULL,
  "originalFilename" TEXT NOT NULL, "mimeType" TEXT NOT NULL, "fileSize" INTEGER NOT NULL, "fileHash" TEXT NOT NULL,
  "storageProvider" TEXT NOT NULL, "storageKey" TEXT NOT NULL, "processingStatus" "ProcessingStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Document_passportId_idx" ON "Document"("passportId"); CREATE INDEX "Document_verificationRequestId_idx" ON "Document"("verificationRequestId"); CREATE INDEX "Document_fileHash_idx" ON "Document"("fileHash");
ALTER TABLE "Document" ADD CONSTRAINT "Document_passportId_fkey" FOREIGN KEY ("passportId") REFERENCES "Passport"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Document" ADD CONSTRAINT "Document_verificationRequestId_fkey" FOREIGN KEY ("verificationRequestId") REFERENCES "VerificationRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "ExtractedIdentityData" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "verificationRequestId" UUID NOT NULL, "passportNumber" TEXT, "fullName" TEXT,
  "dateOfBirth" DATE, "nationality" TEXT, "issueDate" DATE, "expiryDate" DATE, "issuingAuthority" TEXT,
  "extractionConfidence" DOUBLE PRECISION, "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ExtractedIdentityData_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ExtractedIdentityData_verificationRequestId_key" ON "ExtractedIdentityData"("verificationRequestId");
ALTER TABLE "ExtractedIdentityData" ADD CONSTRAINT "ExtractedIdentityData_verificationRequestId_fkey" FOREIGN KEY ("verificationRequestId") REFERENCES "VerificationRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "VerificationResult" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "verificationRequestId" UUID NOT NULL, "checkType" TEXT NOT NULL,
  "status" "ResultStatus" NOT NULL, "confidence" DOUBLE PRECISION, "score" DOUBLE PRECISION, "explanation" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "VerificationResult_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "VerificationResult_verificationRequestId_idx" ON "VerificationResult"("verificationRequestId"); CREATE INDEX "VerificationResult_checkType_idx" ON "VerificationResult"("checkType");
ALTER TABLE "VerificationResult" ADD CONSTRAINT "VerificationResult_verificationRequestId_fkey" FOREIGN KEY ("verificationRequestId") REFERENCES "VerificationRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "FraudIndicator" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "verificationRequestId" UUID NOT NULL, "type" TEXT NOT NULL, "severity" TEXT NOT NULL,
  "description" TEXT NOT NULL, "evidence" JSONB, "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FraudIndicator_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "FraudIndicator_verificationRequestId_idx" ON "FraudIndicator"("verificationRequestId"); CREATE INDEX "FraudIndicator_severity_idx" ON "FraudIndicator"("severity");
ALTER TABLE "FraudIndicator" ADD CONSTRAINT "FraudIndicator_verificationRequestId_fkey" FOREIGN KEY ("verificationRequestId") REFERENCES "VerificationRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "AuditLog" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "userId" UUID, "action" TEXT NOT NULL, "resourceType" TEXT NOT NULL, "resourceId" UUID,
  "metadata" JSONB, "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AuditLog_userId_idx" ON "AuditLog"("userId"); CREATE INDEX "AuditLog_action_idx" ON "AuditLog"("action");
CREATE INDEX "AuditLog_resourceType_resourceId_idx" ON "AuditLog"("resourceType", "resourceId"); CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
