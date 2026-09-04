import type {
  AuditLog,
  FraudIndicator,
  LoginResponse,
  Paginated,
  Passport,
  User,
  VerificationRequest,
  VerificationResult,
} from '@/types/api';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  headers.set('Accept', 'application/json');

  let response: Response;
  try {
    const controller = new AbortController();
const timeout = window.setTimeout(() => controller.abort(), 15000);

try {
  response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
    signal: controller.signal,
  });
} finally {
  window.clearTimeout(timeout);
}
  } catch {
    throw new ApiError('The IdentityShield API is unavailable. Check the backend connection.', 0);
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json().catch(() => null) : await response.text();
  if (!response.ok) {
    const message = typeof payload === 'object' && payload && 'message' in payload ? String(payload.message) : `Request failed (${response.status})`;
    throw new ApiError(message, response.status, payload);
  }
  return payload as T;
}

export const authApi = {
  login: (email: string, password: string) => request<LoginResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => request<User>('/api/auth/me'),
  logout: () => request<void>('/api/auth/logout', { method: 'POST' }),
};

export const passportApi = {
  list: (params: Record<string, string | number | undefined> = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => value !== undefined && search.set(key, String(value)));
    return request<Paginated<Passport>>(`/api/passports${search.toString() ? `?${search}` : ''}`);
  },
  get: (id: string) => request<Passport>(`/api/passports/${encodeURIComponent(id)}`),
  create: (data: Omit<Passport, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>) => request<Passport>('/api/passports', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Omit<Passport, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>>) => request<Passport>(`/api/passports/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id: string) => request<void>(`/api/passports/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  search: (query: string) => request<Paginated<Passport>>(`/api/passports/search?q=${encodeURIComponent(query)}`),
};

export const verificationApi = {
  create: (data: { passportId?: string; document?: File; personPhoto?: File }) => {
    const body = new FormData();
    if (data.passportId) body.set('passportId', data.passportId);
    if (data.document) body.set('document', data.document);
    if (data.personPhoto) body.set('personPhoto', data.personPhoto);
    return request<VerificationRequest>('/api/verifications', { method: 'POST', body });
  },
  list: (params: Record<string, string | number | undefined> = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => value !== undefined && search.set(key, String(value)));
    return request<Paginated<VerificationRequest>>(`/api/verifications${search.toString() ? `?${search}` : ''}`);
  },
  get: (id: string) => request<VerificationRequest>(`/api/verifications/${encodeURIComponent(id)}`),
  results: (id: string) => request<{ results: VerificationResult[]; fraudIndicators: FraudIndicator[] }>(`/api/verifications/${encodeURIComponent(id)}/results`),
  process: (id: string, analysis: unknown) => request<VerificationRequest>(`/api/verifications/${encodeURIComponent(id)}/process`, { method: 'POST', body: JSON.stringify({ analysis }) }),
  setDecision: (id: string, decision: 'CLEAR' | 'REVIEW' | 'REJECTED') => request<VerificationRequest>(`/api/verifications/${encodeURIComponent(id)}/decision`, { method: 'PATCH', body: JSON.stringify({ decision }) }),
};

export const adminApi = {
  createUser: (data: { name:string; email:string; password:string; role:'OFFICER'|'ADMIN' }) => request<User>('/api/admin/users', { method:'POST', body:JSON.stringify(data) }),
  updateUser: (id:string, data: { name?:string; role?:'OFFICER'|'ADMIN'; status?:'ACTIVE'|'DISABLED'; password?:string }) => request<User>(`/api/admin/users/${encodeURIComponent(id)}`, { method:'PATCH', body:JSON.stringify(data) }),
  users: (params: Record<string, string | number | undefined> = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => value !== undefined && search.set(key, String(value)));
    return request<Paginated<User>>(`/api/admin/users${search.toString() ? `?${search}` : ''}`);
  },
  passports: (params: Record<string, string | number | undefined> = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => value !== undefined && search.set(key, String(value)));
    return request<Paginated<Passport>>(`/api/admin/passports${search.toString() ? `?${search}` : ''}`);
  },
  auditLogs: (params: Record<string, string | number | undefined> = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => value !== undefined && search.set(key, String(value)));
    return request<Paginated<AuditLog>>(`/api/admin/audit-logs${search.toString() ? `?${search}` : ''}`);
  },
};
