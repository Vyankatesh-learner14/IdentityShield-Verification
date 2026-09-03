export type Role = 'OFFICER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'DISABLED';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type VerificationStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
export type ResultStatus = 'PASS' | 'WARNING' | 'FAIL' | 'PENDING' | 'ERROR';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Passport {
  id: string;
  passportNumber: string;
  fullName: string;
  dateOfBirth: string | null;
  nationality: string;
  issueDate: string | null;
  expiryDate: string | null;
  issuingCountry: string;
  status: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentRecord {
  id: string;
  passportId?: string;
  verificationRequestId?: string;
  documentType: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  fileHash?: string;
  storageProvider?: string;
  storageKey?: string;
  processingStatus: string;
  createdAt: string;
  updatedAt: string;
}

export interface VerificationRequest {
  id: string;
  passportId: string | null;
  officerId: string;
  status: VerificationStatus;
  riskScore?: number | null;
  riskLevel?: RiskLevel | null;
  decision?: string | null;
  createdAt: string;
  completedAt?: string | null;
  analysis?: Record<string, unknown> | null;
  extractedIdentityData?: ExtractedIdentityData | null;
  results?: VerificationResult[];
  fraudIndicators?: FraudIndicator[];
  passport?: Passport | null;
  documents?: DocumentRecord[];
}

export interface ExtractedIdentityData {
  id: string;
  verificationRequestId: string;
  passportNumber?: string | null;
  fullName?: string | null;
  dateOfBirth?: string | null;
  nationality?: string | null;
  issueDate?: string | null;
  expiryDate?: string | null;
  issuingAuthority?: string | null;
  extractionConfidence?: number | null;
  createdAt: string;
}

export interface VerificationResult {
  id: string;
  verificationRequestId: string;
  checkType: string;
  status: ResultStatus;
  confidence?: number | null;
  score?: number | null;
  explanation: string;
  createdAt: string;
}

export interface FraudIndicator {
  id: string;
  verificationRequestId: string;
  type: string;
  severity: string;
  description: string;
  evidence?: Record<string, unknown> | null;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface LoginResponse {
  user: User;
}
