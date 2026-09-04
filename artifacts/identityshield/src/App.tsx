import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Link, Redirect, Route, Switch, useLocation, useParams, Router as WouterRouter } from 'wouter';
import { AdminDashboardPage, AdminUsersPage, AdminPassportsPage, AdminAuditLogsPage } from '@/pages/admin';
import { authApi, passportApi, verificationApi } from '@/services/api';
import type { Role } from '@/types/api';
import { connectSocket, disconnectSocket } from '@/services/socket';
import { Activity, AlertTriangle, ArrowLeft, Camera, UserRound, ArrowUpRight, BadgeCheck, Bell, BookOpen, Check, ClipboardCheck, Clock3, Database, FileCheck2, FileSearch, FileText, Fingerprint, History, Info, LockKeyhole, Menu, Search, Shield, Upload, X, XCircle, ScanFace } from 'lucide-react';
import { analyzeUploadedDocument } from '@/lib/verification';
import type { VerificationAnalysis } from '@/lib/verification';

type CaseType = 'genuine' | 'tampered' | 'wrong-person';
type ModuleStatus = 'passed' | 'review' | 'failed';
type Decision = 'approved' | 'referred' | 'rejected' | null;
type ModuleResult = { name: string; status: ModuleStatus; label: string; detail: string; score: number; severity: string };
type Verification = {
  id: string; createdAt: string; caseType: CaseType; personName: string; documentType: string; passportNumber: string;
  nationality: string; dateOfBirth: string; issueDate: string; expiryDate: string; riskScore: number; riskLevel: string;
  status: string; faceSimilarity: number; tamperingScore: number; consistency: number; databaseStatus: string; watchlistStatus: string;
  uploadedFile?: string; personFile?: string; documentHash?: string; riskFactors?: string[]; analysis?: VerificationAnalysis;
  reasons: string[]; ocrConfidence: number; mrzFields: string[]; metadata: { issuingCountry: string; source: string; decision: Decision; software?: string; dimensions?: string; exifPresent?: boolean };
  modules: ModuleResult[];
};

const queryClient = new QueryClient();
let currentAccount: LocalAccount | null = null;
type LocalAccount = { name: string; email: string; role: Role; createdAt: string };
function getAccount(): LocalAccount | null { return currentAccount; }
function setAccount(account: LocalAccount | null) { currentAccount = account; }
async function logout() { try { await authApi.logout(); } catch {} currentAccount = null; }

function formatDate(value: string) {

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}
function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
}

function shortHash(value?: string | null) {
  if (!value) return 'Unavailable';
  return `${value.slice(0, 24)}...`;
}

function backendVerificationToUi(v: import('@/types/api').VerificationRequest): Verification {
  const extracted = v.extractedIdentityData;
  const resultBy = (name: string) => v.results?.find(r => r.checkType === name);
  const score = (name: string, fallback = 0) => Number(resultBy(name)?.score ?? fallback);
  const moduleFor = (name: string): ModuleResult => {
    const r = resultBy(name);
    if (!r) return { name, status: 'review', label: 'Pending', detail: 'Screening is queued.', score: 0, severity: 'Pending' };
    const status = r.status === 'PASS' ? 'passed' : r.status === 'FAIL' ? 'failed' : 'review';
    return { name, status, label: r.status === 'PASS' ? 'Passed' : r.status === 'FAIL' ? 'Failed' : 'Review', detail: r.explanation || 'Screening completed.', score: Number(r.score ?? 0), severity: r.status === 'FAIL' ? 'Attention required' : r.status === 'REVIEW' ? 'Review signal' : 'Clear' };
  };
  const decision: Decision = v.decision === 'CLEAR' ? 'approved' : v.decision === 'REVIEW' ? 'referred' : v.decision === 'REJECTED' ? 'rejected' : null;
  const riskScore = Number(v.riskScore ?? 0);
  return {
    id: v.id, createdAt: v.createdAt, caseType: riskScore >= 61 ? 'tampered' : 'genuine',
    personName: extracted?.fullName || v.passport?.fullName || 'Identity not extracted', documentType: 'Passport',
    passportNumber: extracted?.passportNumber || v.passport?.passportNumber || 'Not extracted', nationality: extracted?.nationality || v.passport?.nationality || 'Not extracted',
    dateOfBirth: extracted?.dateOfBirth ? formatDate(extracted.dateOfBirth) : 'Not extracted', issueDate: extracted?.issueDate ? formatDate(extracted.issueDate) : 'Not extracted', expiryDate: extracted?.expiryDate ? formatDate(extracted.expiryDate) : 'Not extracted',
    riskScore, riskLevel: v.riskLevel ? v.riskLevel.charAt(0) + v.riskLevel.slice(1).toLowerCase() : 'Pending', status: v.status, faceSimilarity: score('Face verification'), tamperingScore: score('Tampering analysis'), consistency: score('Identity database'),
    databaseStatus: resultBy('Identity database')?.status === 'PASS' ? 'Match' : resultBy('Identity database')?.status === 'FAIL' ? 'Conflict' : 'Review',
    watchlistStatus: resultBy('Watchlist / validity')?.status === 'PASS' ? 'Clear' : resultBy('Watchlist / validity')?.status === 'FAIL' ? 'Flagged' : 'Review',
    reasons: v.fraudIndicators?.map(f => f.description) || [], ocrConfidence: Number(resultBy('OCR extraction')?.confidence ?? extracted?.extractionConfidence ?? 0), mrzFields: ((v.analysis as any)?.extractedFields?.mrz || []) as string[],
    metadata: { issuingCountry: v.passport?.issuingCountry || 'Not extracted', source: 'Central PostgreSQL + Prototype Screening Engine', decision, software: (v.analysis as any)?.metadata?.software, dimensions: (v.analysis as any)?.metadata?.dimensions, exifPresent: (v.analysis as any)?.metadata?.exifPresent },
    analysis: v.analysis as unknown as VerificationAnalysis | undefined,
    documentHash: (v.analysis as any)?.documentHash,
    modules: ['OCR extraction','Document validation','Tampering analysis','Metadata analysis','Security marks','Face verification','Identity search','Identity database','Watchlist / validity','Risk engine'].map(moduleFor),
    uploadedFile: v.documents?.find(d => d.documentType === 'DOCUMENT')?.originalFilename, personFile: v.documents?.find(d => d.documentType === 'PERSON_PHOTO')?.originalFilename,
  };
}

// Vite uses "./" for a relative production asset base. Wouter expects a URL
// path base, not ".". At the Vercel root the router base should therefore be "".
const viteBaseUrl = import.meta.env.BASE_URL;
const basePath =
  viteBaseUrl === './' || viteBaseUrl === '/'
    ? ''
    : viteBaseUrl.replace(/\/$/, '');

const IconMark = ({ compact = false }: { compact?: boolean }) => <div className="flex items-center gap-3"><div className="relative grid size-9 place-items-center rounded-[11px] bg-[#3fc6b5] text-[#102b30] shadow-[0_6px_14px_rgba(63,198,181,.25)]"><Shield size={20} strokeWidth={2.6}/><span className="absolute right-[7px] top-[7px] size-1.5 rounded-full bg-[#f8ba51]"/></div>{!compact && <div><div className="text-[15px] font-extrabold tracking-[-.03em] text-white">identity<span className="text-[#7de0d3]">shield</span></div><div className="mt-0.5 font-mono text-[8px] uppercase tracking-[.18em] text-[#91a8ae]">verification console</div></div>}</div>;

function StatusPill({ status, children }: { status: ModuleStatus | string; children: ReactNode }) {
  const style = status === 'passed' || status === 'Clear' ? 'bg-[#e4f5f0] text-[#19756c] border-[#bde6dc]' : status === 'failed' || status === 'High' ? 'bg-[#fcedea] text-[#a43d39] border-[#f2c6c1]' : 'bg-[#fff3d9] text-[#936512] border-[#efd79c]';
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[.08em] ${style}`}>{status === 'passed' || status === 'Clear' ? <Check size={12}/> : status === 'failed' || status === 'High' ? <XCircle size={12}/> : <Info size={12}/>} {children}</span>;
}

function Shell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [mobile, setMobile] = useState(false);
  return <div className="identity-shell relative flex min-h-[100dvh] text-[#243940]">
    <aside className={`fixed inset-y-0 left-0 z-30 flex w-[246px] flex-col border-r border-[#283f46] bg-[#152c32] px-4 py-5 transition-transform duration-300 md:relative md:translate-x-0 ${mobile ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="mb-10 px-2"><IconMark/></div>
      <div className="mb-3 px-3 font-mono text-[9px] uppercase tracking-[.18em] text-[#68838a]">Workspace</div>
      <nav className="space-y-1">
        <Link data-testid="link-workspace" href="/workspace" onClick={() => setMobile(false)} className={`flex items-center gap-3 rounded-[10px] px-3 py-3 text-[13px] font-semibold transition ${location === '/' || location === '/workspace' ? 'bg-[#20434a] text-[#b2f1e8] shadow-[inset_3px_0_#59d2c3]' : 'text-[#9db3b8] hover:bg-[#1d3940] hover:text-white'}`}><ScanFace size={17}/><span>Current verification</span></Link>
        <Link data-testid="link-history" href="/history" onClick={() => setMobile(false)} className={`flex items-center gap-3 rounded-[10px] px-3 py-3 text-[13px] font-semibold transition ${location === '/history' ? 'bg-[#20434a] text-[#b2f1e8] shadow-[inset_3px_0_#59d2c3]' : 'text-[#9db3b8] hover:bg-[#1d3940] hover:text-white'}`}><History size={17}/><span>Verification history</span></Link>
        <Link data-testid="link-my-data" href="/my-data" onClick={() => setMobile(false)} className={`flex items-center gap-3 rounded-[10px] px-3 py-3 text-[13px] font-semibold transition ${location === '/my-data' ? 'bg-[#20434a] text-[#b2f1e8] shadow-[inset_3px_0_#59d2c3]' : 'text-[#9db3b8] hover:bg-[#1d3940] hover:text-white'}`}><FileText size={17}/><span>Passport dataset</span></Link>{getAccount()?.role === 'ADMIN' && <><div className="my-4 border-t border-[#294149]"/><div className="mb-3 px-3 font-mono text-[9px] uppercase tracking-[.18em] text-[#68838a]">Administration</div><Link href="/admin" onClick={() => setMobile(false)} className={`flex items-center gap-3 rounded-[10px] px-3 py-3 text-[13px] font-semibold transition ${location.startsWith('/admin') ? 'bg-[#20434a] text-[#b2f1e8] shadow-[inset_3px_0_#59d2c3]' : 'text-[#9db3b8] hover:bg-[#1d3940] hover:text-white'}`}><Shield size={17}/><span>Admin control center</span></Link></>}
      </nav>
      <div className="mt-auto space-y-4">
        <div className="rounded-xl border border-[#2b4b50] bg-[#19383e] p-3.5"><div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-[#c4d8da]"><Database size={14} className="text-[#72d8cb]"/> Central PostgreSQL database</div><p className="text-[10px] leading-relaxed text-[#83a1a6]">Passport records are shared through the central PostgreSQL database.</p></div>
        <div className="flex items-center gap-3 border-t border-[#294149] px-2 pt-4"><div className="grid size-8 place-items-center rounded-full bg-[#ccedf0] text-[11px] font-extrabold text-[#28616a]">AR</div><div className="min-w-0"><div className="truncate text-[12px] font-bold text-[#d9e7e7]">{getAccount()?.name || "Officer"}</div><div className="font-mono text-[9px] text-[#78949a]">{getAccount()?.email || "LOCAL ACCOUNT"}</div></div><button title="Log out" onClick={async () => { await logout(); window.location.href = `${basePath || ""}/`; }} className="ml-auto rounded-lg p-2 text-[#78949a] hover:bg-[#1d3940] hover:text-white"><span className="text-[10px] font-bold">Log out</span></button></div>
      </div>
    </aside>
    {mobile && <button aria-label="Close menu" data-testid="button-close-menu" onClick={() => setMobile(false)} className="fixed inset-0 z-20 bg-[#10282c]/40 md:hidden"><span className="sr-only">Close</span></button>}
    <main className="relative min-w-0 flex-1">
      <header className="flex h-[72px] items-center justify-between border-b border-[#d6e0e5] bg-[#f5f8fa]/90 px-5 backdrop-blur-md md:px-10"><div className="flex items-center gap-3"><button data-testid="button-open-menu" onClick={() => setMobile(true)} className="rounded-lg p-2 text-[#35515a] hover:bg-[#e6eff1] md:hidden"><Menu size={20}/></button><div className="hidden font-mono text-[10px] uppercase tracking-[.18em] text-[#779098] md:block">{location === '/history' ? 'Case archive' : location.startsWith('/report') ? 'Verification report' : 'Live workspace'}</div></div><div className="flex items-center gap-4"><div className="hidden items-center gap-2 text-[11px] text-[#627a81] sm:flex"><span className="size-2 rounded-full bg-[#43c5a9] shadow-[0_0_0_3px_#d8f3ed]"/> Systems operational</div><button data-testid="button-notifications" className="relative rounded-lg p-2 text-[#58727a] hover:bg-[#e6eff1]"><Bell size={18}/><span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-[#e6a842]"/></button><div className="hidden h-7 w-px bg-[#d6e0e5] sm:block"/><span className="font-mono text-[10px] text-[#789098]">{Intl.DateTimeFormat().resolvedOptions().timeZone}</span></div></header>
      {children}
    </main>
  </div>;
}

function PageTitle({ eyebrow, title, description, action }: { eyebrow: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><div className="mb-2 font-mono text-[10px] font-medium uppercase tracking-[.19em] text-[#4a9e95]">{eyebrow}</div><h1 className="text-[29px] font-extrabold tracking-[-.045em] text-[#20343b] md:text-[35px]">{title}</h1>{description && <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-[#71858b]">{description}</p>}</div>{action}</div>;
}

function RiskScore({ score }: { score: number }) {
  const color = score < 30 ? '#31a995' : score < 65 ? '#d39732' : '#c65e58';
  const circumference = 2 * Math.PI * 48;
  return <div className="relative size-[128px] shrink-0"><svg viewBox="0 0 112 112" className="size-full -rotate-90"><circle cx="56" cy="56" r="48" fill="none" stroke="#dce8ea" strokeWidth="8"/><circle cx="56" cy="56" r="48" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - score / 100)} /></svg><div className="absolute inset-0 grid place-items-center text-center"><div><div className="font-mono text-[28px] font-medium leading-none text-[#263c43]">{score}</div><div className="mt-1 font-mono text-[8px] uppercase tracking-[.12em] text-[#789097]">risk score</div></div></div></div>;
}

function ModuleCard({ module }: { module: ModuleResult }) {
  const good = module.status === 'passed'; const bad = module.status === 'failed';
  return <div className="group rounded-xl border border-[#dbe5e7] bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#9acfc7] hover:shadow-quiet"><div className="mb-4 flex items-start justify-between gap-3"><div className={`grid size-9 place-items-center rounded-lg ${good ? 'bg-[#e5f6f1] text-[#218c7e]' : bad ? 'bg-[#fdeceb] text-[#b14d47]' : 'bg-[#fff3d9] text-[#a77717]'}`}>{module.name === 'Person authenticity' ? <Fingerprint size={18}/> : module.name === 'Database screening' ? <Database size={18}/> : <FileCheck2 size={18}/>}</div><StatusPill status={module.status}>{module.label}</StatusPill></div><h3 className="text-[13px] font-bold text-[#2a4047]">{module.name}</h3><p className="mt-1.5 min-h-[38px] text-[11px] leading-relaxed text-[#72858a]">{module.detail}</p><div className="mt-4 flex items-end justify-between"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e7eff0]"><div className={`h-full rounded-full ${good ? 'bg-[#43b9a8]' : bad ? 'bg-[#d16a62]' : 'bg-[#e2ab43]'}`} style={{ width: `${module.score}%` }}/></div><span className="ml-3 font-mono text-[11px] text-[#537078]">{module.score.toFixed(1)}%</span></div><div className="mt-2 font-mono text-[9px] uppercase tracking-[.08em] text-[#9aaeb2]">{module.severity}</div></div>;
}

function Workspace({ history, onNew }: { history: Verification[]; onNew: () => void }) {
  const latest = history[0];
  if (!latest) return <div className="mx-auto max-w-[1320px] px-5 py-8 md:px-10 md:py-10"><PageTitle eyebrow="Passport authentication" title="Verification workspace" description="Upload a passport and compare it with the 15-document reference dataset." action={<button data-testid="button-start-verification" onClick={onNew} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#226e69] px-4 text-[12px] font-bold text-white shadow-[0_7px_16px_rgba(34,110,105,.2)] transition hover:-translate-y-0.5 hover:bg-[#185c58]"><Upload size={16}/> Upload passport <ArrowUpRight size={15}/></button>}/><div className="grid min-h-[360px] place-items-center rounded-2xl border border-dashed border-[#c9dadd] bg-[#f8fbfb] px-6 text-center"><div><div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#e3f4f0] text-[#2f988a]"><FileSearch size={25}/></div><h2 className="mt-5 text-[18px] font-extrabold text-[#314b52]">No passport has been verified yet</h2><p className="mx-auto mt-2 max-w-md text-[12px] leading-relaxed text-[#81959a]">Start a new verification to compare the uploaded document against the supplied dataset and generate a field-level tampering report.</p></div></div></div>;
  return <div className="mx-auto max-w-[1320px] px-5 py-8 md:px-10 md:py-10"><div className="reveal mb-9 flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><div className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[.2em] text-[#4a9e95]"><span className="size-1.5 rounded-full bg-[#42bca9]"/> Active station · 04</div><h1 className="text-[31px] font-extrabold leading-tight tracking-[-.05em] text-[#20343b] md:text-[40px]">Verification workspace</h1><p className="mt-2 text-[13px] text-[#71858b]">Review identity evidence with a clear separation between document and person.</p></div><button data-testid="button-start-verification" onClick={onNew} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#226e69] px-4 text-[12px] font-bold text-white shadow-[0_7px_16px_rgba(34,110,105,.2)] transition hover:-translate-y-0.5 hover:bg-[#185c58]"><ScanFace size={16}/> Start new verification <ArrowUpRight size={15}/></button></div><div className="reveal reveal-delay-1 mb-7 flex flex-wrap items-center gap-3 rounded-lg border border-[#d7e3e5] bg-[#f8fbfb] px-4 py-3 text-[11px] text-[#668087]"><LockKeyhole size={14} className="text-[#4ba99d]"/><span>Session protected</span><span className="h-3 w-px bg-[#d1dfe1]"/><span className="font-mono text-[10px]">LAST SYNC {formatTime(latest.createdAt)} UTC</span><span className="ml-auto inline-flex items-center gap-1.5 text-[#3f9084]"><span className="size-1.5 rounded-full bg-[#43b9a8]"/>Central database connected</span></div><section className="reveal reveal-delay-2 rounded-2xl border border-[#d6e2e4] bg-white p-5 shadow-quiet md:p-7"><div className="mb-7 flex flex-col justify-between gap-5 border-b border-[#e5edef] pb-6 lg:flex-row lg:items-center"><div className="flex items-center gap-4"><div className="grid size-12 place-items-center rounded-xl bg-[#e2f3ef] text-[#238e80]"><FileSearch size={23}/></div><div><div className="mb-1 flex items-center gap-2"><span className="font-mono text-[10px] uppercase tracking-[.14em] text-[#789198]">Latest verification</span><StatusPill status={latest.riskLevel}>{latest.riskLevel} risk</StatusPill></div><h2 data-testid="text-latest-person" className="text-[21px] font-extrabold tracking-[-.035em] text-[#243a41]">{latest.personName}</h2><div className="mt-1 flex items-center gap-2 font-mono text-[10px] text-[#83979c]"><span>{latest.id}</span><span className="text-[#c7d2d4]">/</span><span>{formatDate(latest.createdAt)} · {formatTime(latest.createdAt)}</span></div></div></div><div className="flex items-center gap-4"><RiskScore score={latest.riskScore}/><Link data-testid={`link-report-${latest.id}`} href={`/report/${latest.id}`} className="hidden items-center gap-2 rounded-lg border border-[#cbdcde] px-3 py-2 text-[11px] font-bold text-[#3f6d72] transition hover:border-[#68bcb1] hover:bg-[#eef9f6] sm:inline-flex">Open report <ArrowUpRight size={14}/></Link></div></div><div className="grid gap-8 lg:grid-cols-[1.05fr_1fr]"><div><div className="mb-3 flex items-center justify-between"><h3 className="text-[12px] font-extrabold uppercase tracking-[.08em] text-[#59747a]">Identity record</h3><span className="font-mono text-[10px] text-[#93a5a9]">MATCH {latest.consistency.toFixed(1)}%</span></div><div className="grid grid-cols-2 gap-x-8 gap-y-5 border-l-2 border-[#b4dfd7] pl-4 sm:grid-cols-3">{[['Name', latest.personName], ['Document', latest.documentType], ['Passport no.', latest.passportNumber], ['Nationality', latest.nationality], ['Date of birth', latest.dateOfBirth], ['Valid until', latest.expiryDate]].map(([label, value]) => <div key={label}><div className="font-mono text-[9px] uppercase tracking-[.12em] text-[#98aaae]">{label}</div><div data-testid={`value-${label.toLowerCase().replaceAll(' ', '-')}`} className="mt-1 text-[12px] font-semibold text-[#344d54]">{value}</div></div>)}</div></div><div><h3 className="mb-3 text-[12px] font-extrabold uppercase tracking-[.08em] text-[#59747a]">Decision signals</h3><div className="space-y-2.5">{latest.modules.map((module, index) => <div key={module.name} className="flex items-center gap-3 rounded-lg bg-[#f5f9f9] px-3 py-2.5"><span className="font-mono text-[9px] text-[#a0b0b4]">0{index + 1}</span><span className="flex-1 text-[11px] font-semibold text-[#4f6970]">{module.name}</span><StatusPill status={module.status}>{module.label}</StatusPill></div>)}</div></div></div></section><div className="mt-8 flex items-center justify-between"><div><div className="font-mono text-[10px] uppercase tracking-[.16em] text-[#4a9e95]">Evidence modules</div><h2 className="mt-1 text-[19px] font-extrabold tracking-[-.03em] text-[#2a4047]">Trace every signal</h2></div><Link data-testid="link-history-from-workspace" href="/history" className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#3f827d] hover:text-[#225e5a]">View all cases <ArrowUpRight size={14}/></Link></div><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{latest.modules.map((module, index) => <div key={module.name} className={`reveal reveal-delay-${index + 1}`}><ModuleCard module={module}/></div>)}</div></div>;
}

function NewVerification({ onClose, onComplete }: { onClose: () => void; onComplete: (item: Verification) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [personFile, setPersonFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [personPreview, setPersonPreview] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const personInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const progress = ['Ingesting passport image', 'Running OCR and MRZ extraction', 'Validating identity fields and dates', 'Running tamper + metadata forensics', 'Verifying traveller face and identity links', 'Checking watchlist and calculating risk', 'Report ready'];

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
  }, []);

  const chooseFile = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    if (!picked) return;
    if (!picked.type.startsWith('image/')) { setError('Please choose an image file.'); return; }
    setError(null); setFile(picked);
    setPreview(URL.createObjectURL(picked));
  };

  const choosePerson = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    if (!picked) return;
    if (!picked.type.startsWith('image/')) { setError('Please choose a person image.'); return; }
    setError(null); setPersonFile(picked); setPersonPreview(URL.createObjectURL(picked));
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      streamRef.current = stream; setCameraOpen(true);
      window.setTimeout(() => { if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play().catch(() => {}); } }, 50);
    } catch {
      setError('Camera access was unavailable. Use the person-photo upload instead.');
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null; setCameraOpen(false);
  };

  const capturePerson = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) { setError('Camera frame is not ready yet.'); return; }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    canvas.toBlob(blob => {
      if (!blob) return;
      const captured = new File([blob], `traveller-capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
      setPersonFile(captured); setPersonPreview(URL.createObjectURL(captured)); stopCamera();
    }, 'image/jpeg', .92);
  };

  const run = async () => {
    if (!file) { setError('Upload a passport image before creating a verification request.'); return; }
    setError(null); setProcessing(true); setStep(0);
    try {
      setStep(0);
      const created = await verificationApi.create({ passportId: undefined, document: file, personPhoto: personFile ?? undefined });
      setStep(1);
      await new Promise(resolve => window.setTimeout(resolve, 250));
      setStep(2);
      const analysis = await analyzeUploadedDocument(file, personFile ?? undefined);
      setStep(4);
      await new Promise(resolve => window.setTimeout(resolve, 150));
      setStep(5);
      const processed = await verificationApi.process(created.id, analysis);
      setStep(6);
      await new Promise(resolve => window.setTimeout(resolve, 250));
      onComplete(backendVerificationToUi(processed));
    } catch (err) {
      setProcessing(false);
      setError(err instanceof Error ? err.message : 'Unable to create verification request.');
    }
  };

  return <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#142e33]/55 p-4 backdrop-blur-sm"><div className="my-6 w-full max-w-[820px] overflow-hidden rounded-2xl border border-[#d5e3e3] bg-[#f8fbfb] shadow-[0_28px_80px_rgba(11,40,45,.28)]">
    <div className="flex items-start justify-between border-b border-[#dce8e8] bg-white px-6 py-5"><div><div className="font-mono text-[10px] uppercase tracking-[.16em] text-[#4a9e95]">New case / passport intake</div><h2 className="mt-1 text-[23px] font-extrabold tracking-[-.04em] text-[#243c43]">Authenticate a passport</h2></div><button data-testid="button-close-verification" onClick={onClose} className="rounded-lg p-2 text-[#789198] hover:bg-[#edf3f3]"><X size={18}/></button></div>
    {!processing ? <div className="p-6">
      <div className="mb-6"><h3 className="text-[12px] font-extrabold uppercase tracking-[.08em] text-[#587178]">1. Passport document</h3><p className="mt-1 text-[11px] leading-relaxed text-[#8a9da1]">The upload is stored in the central database, then the prototype screening engine evaluates OCR, MRZ, document integrity, face similarity, identity links, validity and risk.</p></div>
      <input data-testid="input-document-upload" ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" capture="environment" onChange={chooseFile} className="hidden"/>
      {file ? <div className="rounded-xl border border-[#b9dfd8] bg-[#ecf8f5] p-4"><div className="flex items-center gap-4"><div className="size-20 shrink-0 overflow-hidden rounded-lg border border-[#c3e4df] bg-white">{preview && <img src={preview} alt="Uploaded passport preview" className="size-full object-cover"/>}</div><div className="min-w-0 flex-1"><div className="truncate text-[12px] font-bold text-[#37625f]">{file.name}</div><div className="mt-1 font-mono text-[10px] text-[#77a29b]">{(file.size / 1024).toFixed(0)} KB · browser-local</div><div className="mt-2 text-[10px] text-[#64827e]">Secure upload · PostgreSQL request · screening engine ready</div></div><button data-testid="button-remove-upload" onClick={() => { setFile(null); setPreview(null); }} className="rounded-md p-2 text-[#6c9891] hover:bg-white"><X size={15}/></button></div></div> : <button data-testid="button-upload-document" onClick={() => inputRef.current?.click()} className="flex w-full items-center gap-4 rounded-xl border border-dashed border-[#b8cecf] bg-white p-5 text-left transition hover:border-[#62b9ae] hover:bg-[#f4fbfa]"><div className="grid size-11 place-items-center rounded-lg bg-[#edf4f4] text-[#4b8e8c]"><Upload size={19}/></div><div><div className="text-[12px] font-bold text-[#48646a]">Upload passport image</div><div className="mt-1 text-[10px] text-[#92a4a8]">JPG, PNG or WEBP</div></div></button>}
      <div className="mt-6"><h3 className="text-[12px] font-extrabold uppercase tracking-[.08em] text-[#587178]">2. Person / traveller verification</h3><p className="mt-1 text-[11px] text-[#8a9da1]">Upload a person photo or capture a webcam frame. This is compared with the passport portrait.</p>
        <input data-testid="input-person-upload" ref={personInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={choosePerson} className="hidden"/>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <button data-testid="button-upload-person" onClick={() => personInputRef.current?.click()} className="rounded-xl border border-dashed border-[#b8cecf] bg-white p-4 text-left hover:border-[#62b9ae]"><div className="flex items-center gap-3"><UserRound size={19} className="text-[#4b8e8c]"/><div><div className="text-[11px] font-bold text-[#48646a]">Upload traveller photo</div><div className="text-[10px] text-[#92a4a8]">Portrait JPG, PNG or WEBP</div></div></div></button>
          <button data-testid="button-open-camera" onClick={cameraOpen ? stopCamera : startCamera} className="rounded-xl border border-[#b8cecf] bg-white p-4 text-left hover:border-[#62b9ae]"><div className="flex items-center gap-3"><Camera size={19} className="text-[#4b8e8c]"/><div><div className="text-[11px] font-bold text-[#48646a]">{cameraOpen ? 'Stop camera' : 'Capture from webcam'}</div><div className="text-[10px] text-[#92a4a8]">Browser camera permission required</div></div></div></button>
        </div>
        {cameraOpen && <div className="mt-3 overflow-hidden rounded-xl border border-[#cbdcde] bg-[#152c32] p-3"><video ref={videoRef} className="mx-auto max-h-[260px] w-full rounded-lg object-contain" playsInline muted/><button data-testid="button-capture-person" onClick={capturePerson} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#3fc6b5] px-4 py-2.5 text-[11px] font-bold text-[#102b30]"><Camera size={15}/> Capture traveller</button></div>}
        {personFile && <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#b9dfd8] bg-[#ecf8f5] p-3"><div className="size-14 overflow-hidden rounded-lg bg-white">{personPreview && <img src={personPreview} alt="Traveller" className="size-full object-cover"/>}</div><div className="min-w-0 flex-1"><div className="truncate text-[11px] font-bold text-[#37625f]">{personFile.name}</div><div className="font-mono text-[9px] text-[#77a29b]">Ready for face verification</div></div><button onClick={() => { setPersonFile(null); setPersonPreview(null); }} className="p-2 text-[#6c9891]"><X size={15}/></button></div>}
      </div>
      {error && <div className="mt-5 flex items-start gap-2 rounded-lg border border-[#f0c8c4] bg-[#fff1ef] p-3 text-[10px] leading-relaxed text-[#9c4a45]"><AlertTriangle size={15} className="mt-0.5 shrink-0"/>{error}</div>}
      <div className="mt-6 grid gap-3 sm:grid-cols-4"><div className="rounded-lg bg-white p-3"><div className="font-mono text-[9px] uppercase tracking-[.1em] text-[#93a5a9]">Database</div><div className="mt-1 text-[12px] font-bold text-[#4b676d]">Central DB</div></div><div className="rounded-lg bg-white p-3"><div className="font-mono text-[9px] uppercase tracking-[.1em] text-[#93a5a9]">OCR</div><div className="mt-1 text-[12px] font-bold text-[#4b676d]">Text + MRZ</div></div><div className="rounded-lg bg-white p-3"><div className="font-mono text-[9px] uppercase tracking-[.1em] text-[#93a5a9]">Identity</div><div className="mt-1 text-[12px] font-bold text-[#4b676d]">Face + links</div></div><div className="rounded-lg bg-white p-3"><div className="font-mono text-[9px] uppercase tracking-[.1em] text-[#93a5a9]">Decision</div><div className="mt-1 text-[12px] font-bold text-[#4b676d]">Risk 0–100</div></div></div>
      <div className="mt-7 flex justify-end gap-3"><button data-testid="button-cancel-verification" onClick={onClose} className="rounded-lg px-4 py-2.5 text-[11px] font-bold text-[#6f858a] hover:bg-[#eaf1f2]">Cancel</button><button data-testid="button-run-verification" onClick={run} disabled={!file} className="inline-flex items-center gap-2 rounded-lg bg-[#226e69] px-4 py-2.5 text-[11px] font-bold text-white shadow-[0_7px_16px_rgba(34,110,105,.2)] hover:bg-[#185c58] disabled:cursor-not-allowed disabled:opacity-45"><Activity size={15}/> Run full screening</button></div>
    </div> : <div className="p-8 md:p-12"><div className="mx-auto max-w-[520px] text-center"><div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-[#e0f5f0] text-[#319c8d]"><Activity size={29} className="animate-pulse"/></div><div className="font-mono text-[10px] uppercase tracking-[.18em] text-[#4a9e95]">Verification in progress</div><h3 className="mt-2 text-[22px] font-extrabold tracking-[-.04em] text-[#294149]">{progress[step]}</h3><p className="mt-2 text-[12px] text-[#809298]">Persisting verification request · step {step + 1} of {progress.length}</p><div className="progress-sheen mt-6 h-2 overflow-hidden rounded-full bg-[#e5eeee]"><div className="h-full rounded-full bg-[#55bfb1] transition-all duration-500" style={{width:`${((step+1)/progress.length)*100}%`}}/></div><div className="mt-6 grid grid-cols-2 gap-2 text-left sm:grid-cols-4">{['Upload','Persistence','OCR + MRZ','Forensics','Identity','Risk engine','Audit'].map((x,i)=><div key={x} className="rounded-lg bg-white p-2.5 font-mono text-[9px] text-[#6e858a]">{i<step+1?'✓':'○'} {x}</div>)}</div></div></div>}
  </div></div>;
}

function HistoryPage({ history }: { history: Verification[] }) {
  const [query, setQuery] = useState(''); const [filter, setFilter] = useState('All cases');
  const filtered = useMemo(() => history.filter((item) => `${item.personName} ${item.id} ${item.passportNumber}`.toLowerCase().includes(query.toLowerCase()) && (filter === 'All cases' || item.riskLevel === filter)), [history, query, filter]);
  return <div className="mx-auto max-w-[1320px] px-5 py-8 md:px-10 md:py-10"><PageTitle eyebrow="Evidence archive" title="Verification history" description="A central audit trail of verification requests. Select any case to inspect its persisted processing state."/><div className="mb-5 flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><Search size={16} className="absolute left-3.5 top-3.5 text-[#91a5aa]"/><input data-testid="input-history-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, case ID or passport number" className="h-11 w-full rounded-lg border border-[#d1dfe1] bg-white pl-10 pr-4 text-[12px] text-[#344d54] outline-none placeholder:text-[#9cafb3] focus:border-[#62b9ae] focus:ring-2 focus:ring-[#d6f0eb]"/></div><select data-testid="select-history-filter" value={filter} onChange={(e) => setFilter(e.target.value)} className="h-11 rounded-lg border border-[#d1dfe1] bg-white px-4 text-[11px] font-bold text-[#547078] outline-none focus:border-[#62b9ae]"><option>All cases</option><option>Low</option><option>Medium</option><option>High</option></select></div><div className="mb-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[.12em] text-[#91a4a8]"><span>{filtered.length} {filtered.length === 1 ? 'case' : 'cases'} shown</span><span className="hidden sm:block">Newest first · PostgreSQL record</span></div>{filtered.length === 0 ? <div className="grid min-h-[300px] place-items-center rounded-2xl border border-dashed border-[#c9dadd] bg-[#f8fbfb] px-6 text-center"><div><div className="mx-auto grid size-12 place-items-center rounded-xl bg-[#e4f0f1] text-[#72949a]"><Search size={21}/></div><h2 className="mt-4 text-[15px] font-extrabold text-[#49636a]">No matching cases</h2><p className="mt-1 text-[12px] text-[#899ca1]">Try a different name, ID or risk filter.</p></div></div> : <div className="overflow-hidden rounded-2xl border border-[#d6e2e4] bg-white shadow-quiet"><div className="hidden grid-cols-[1.2fr_1fr_.8fr_.75fr_.8fr_28px] gap-4 border-b border-[#e4ecee] bg-[#f7fafa] px-5 py-3 font-mono text-[9px] uppercase tracking-[.13em] text-[#91a4a8] md:grid"><span>Person / case</span><span>Document</span><span>Reviewed</span><span>Risk</span><span>Decision</span><span/></div>{filtered.map((item, index) => <Link data-testid={`link-history-case-${item.id}`} href={`/report/${item.id}`} key={item.id} className={`grid gap-3 border-b border-[#e8eff0] px-5 py-4 transition last:border-0 hover:bg-[#f4faf8] md:grid-cols-[1.2fr_1fr_.8fr_.75fr_.8fr_28px] md:items-center md:gap-4 ${index === 0 ? 'reveal' : ''}`}><div><div className="text-[13px] font-extrabold text-[#344d54]">{item.personName}</div><div className="mt-1 font-mono text-[10px] text-[#98aaae]">{item.id} · {item.nationality}</div></div><div className="text-[11px] text-[#627b82]"><span className="font-semibold">{item.documentType}</span><span className="ml-2 font-mono text-[10px] text-[#91a3a7]">{item.passportNumber}</span></div><div className="font-mono text-[10px] text-[#71878c]">{formatDate(item.createdAt)}<span className="ml-2 text-[#a6b5b8]">{formatTime(item.createdAt)}</span></div><div><StatusPill status={item.riskLevel}>{item.riskLevel}</StatusPill></div><div className="text-[11px] font-bold capitalize text-[#4e696f]">{item.metadata.decision ?? 'Pending'}</div><ArrowUpRight size={15} className="hidden text-[#67a79f] md:block"/></Link>)}</div>}<div className="mt-5 flex items-center gap-2 rounded-lg bg-[#e8f1f2] px-3 py-2.5 text-[10px] text-[#71878c]"><Info size={14} className="shrink-0 text-[#69939a]"/> Verification history is loaded from PostgreSQL. Each submitted case is processed by the prototype screening engine and its results are persisted centrally.</div></div>;
}

function ReportPage({ history, onDecision }: { history: Verification[]; onDecision: (id: string, decision: Exclude<Decision, null>) => void }) {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const [item, setItem] = useState<Verification | null>(id ? (history.find((entry) => entry.id === id) ?? null) : null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const latest = history.find((entry) => entry.id === id);
    if (latest) setItem(latest);
  }, [history, id]);

  useEffect(() => {
    if (!id) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    verificationApi.get(id)
      .then((result) => { if (!cancelled) setItem(backendVerificationToUi(result)); })
      .catch((err) => { if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Unable to load verification report.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id]);

  if (loading) return <div className="mx-auto max-w-[800px] px-5 py-20 text-center font-mono text-[11px] text-[#5e7b81]">Loading verification report…</div>;
  if (!item) return <div className="mx-auto max-w-[800px] px-5 py-20 text-center"><XCircle className="mx-auto text-[#ba605a]" size={35}/><h1 className="mt-4 text-2xl font-extrabold text-[#294149]">{loadError || 'Verification not found'}</h1><Link data-testid="link-back-history-missing" href="/history" className="mt-4 inline-flex text-[12px] font-bold text-[#3b8f85]">Return to history</Link></div>;
  const decision = item.metadata.decision;
  return <div className="mx-auto max-w-[1320px] px-5 py-8 md:px-10 md:py-10"><button data-testid="button-back-report" onClick={() => setLocation('/history')} className="mb-7 inline-flex items-center gap-2 text-[11px] font-bold text-[#668187] hover:text-[#2e7470]"><ArrowLeft size={15}/> Back to history</button><PageTitle eyebrow={`Case report · ${item.id}`} title={item.personName} description={`${item.documentType} issued by ${item.nationality} · reviewed ${formatDate(item.createdAt)} at ${formatTime(item.createdAt)}`} action={<div className="flex items-center gap-2"><button data-testid="button-print-report" onClick={() => window.print()} className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#cbdcde] bg-white px-3 text-[11px] font-bold text-[#4c6c73] hover:border-[#79bcb4]"><ClipboardCheck size={15}/> Print report</button></div>}/><div className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]"><section className="rounded-2xl border border-[#d6e2e4] bg-white p-6 shadow-quiet md:p-7"><div className="flex flex-col justify-between gap-5 border-b border-[#e4edef] pb-6 sm:flex-row sm:items-center"><div><div className="font-mono text-[10px] uppercase tracking-[.15em] text-[#91a4a8]">Final assessment</div><div className="mt-2 flex items-center gap-3"><StatusPill status={item.riskLevel}>{item.riskLevel} risk</StatusPill><span className="font-mono text-[10px] text-[#91a4a8]">STATUS / {item.status.toUpperCase()}</span></div></div><RiskScore score={item.riskScore}/></div><div className="mt-6 grid gap-3 sm:grid-cols-3">{[['Document integrity', item.tamperingScore, '100% = no tamper signal'], ['Photo integrity', item.faceSimilarity, 'Visual portrait similarity'], ['Reference match', item.consistency, 'Supplied dataset match']].map(([label, score, caption]) => <div key={label as string} className="rounded-xl bg-[#f5f9f9] p-4"><div className="font-mono text-[9px] uppercase tracking-[.1em] text-[#91a4a8]">{label as string}</div><div className="mt-2 text-[24px] font-extrabold tracking-[-.05em] text-[#314950]">{Number(score).toFixed(1)}<span className="text-[12px] text-[#8da0a4]">%</span></div><div className="mt-1 text-[10px] text-[#7f9499]">{caption as string}</div></div>)}</div></section><section className="rounded-2xl border border-[#d6e2e4] bg-[#193a40] p-6 text-[#e3f2f1] shadow-quiet md:p-7"><div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[.16em] text-[#80d4c8]"><Shield size={14}/> Officer decision</div><h2 className="mt-3 text-[21px] font-extrabold tracking-[-.04em]">Record an outcome</h2><p className="mt-2 text-[11px] leading-relaxed text-[#9fc0c2]">Your decision becomes part of the local audit trail for this case.</p><div className="mt-6 space-y-2">{([['approved', 'Approve entry', 'Evidence supports this identity'], ['referred', 'Refer for secondary review', 'Keep case open for escalation'], ['rejected', 'Reject entry', 'Evidence does not support entry']] as const).map(([value, label, detail]) => <button data-testid={`button-decision-${value}`} key={value} onClick={() => onDecision(item.id, value)} className={`flex w-full items-center gap-3 rounded-lg border px-3 py-3 text-left transition ${decision === value ? 'border-[#63d0c0] bg-[#28565a]' : 'border-[#356067] bg-[#21484e] hover:border-[#6abdb3]'}`}><span className={`grid size-7 place-items-center rounded-full ${value === 'approved' ? 'bg-[#a1e5d6] text-[#1a625c]' : value === 'referred' ? 'bg-[#f1cf81] text-[#765918]' : 'bg-[#e99d98] text-[#7c302d]'}`}>{value === 'approved' ? <Check size={14}/> : value === 'referred' ? <Clock3 size={14}/> : <X size={14}/>}</span><span className="flex-1"><span className="block text-[11px] font-bold">{label}</span><span className="mt-0.5 block text-[10px] text-[#9fc0c2]">{detail}</span></span>{decision === value && <BadgeCheck size={16} className="text-[#83dfd1]"/>}</button>)}</div>{decision && <div className="mt-5 flex items-center gap-2 rounded-lg bg-[#28565a] px-3 py-2 text-[10px] text-[#b4e6df]"><Check size={13}/> Decision saved to central database · {decision}</div>}</section></div>{item.analysis && <section className="mt-5 rounded-2xl border border-[#d6e2e4] bg-white p-6 shadow-quiet md:p-7"><div className="flex flex-col justify-between gap-4 border-b border-[#e5edef] pb-5 md:flex-row md:items-center"><div><div className="font-mono text-[10px] uppercase tracking-[.15em] text-[#4a9e95]">Forensic field report</div><h2 className="mt-1 text-[19px] font-extrabold tracking-[-.03em] text-[#2c444b]">What changed?</h2><p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-[#7b9095]">The report compares the upload with the closest document in your supplied dataset and highlights suspicious regions. This is a prototype visual-forensics signal, not a government authenticity determination.</p></div>{item.uploadedFile && <span className="font-mono text-[10px] text-[#8da1a5]">FILE / {item.uploadedFile}</span>}</div><div className="mt-5 grid gap-4 lg:grid-cols-[.8fr_1.2fr]"><div>{item.analysis.referenceImage && <div className="overflow-hidden rounded-xl border border-[#dce7e8] bg-[#f6f9f9]"><img src={item.analysis.referenceImage} alt="Matched dataset reference" className="max-h-[390px] w-full object-contain"/><div className="border-t border-[#dce7e8] px-3 py-2 font-mono text-[9px] uppercase tracking-[.1em] text-[#83999e]">Matched reference document #{item.analysis.matchedReferenceId}</div></div>}{!item.analysis.referenceImage && <div className="grid min-h-[180px] place-items-center rounded-xl border border-dashed border-[#d6e1e3] bg-[#f8fbfb] p-6 text-center text-[11px] text-[#80959a]"><XCircle size={25} className="mb-2 text-[#b75c56]"/>No supplied reference document was authenticated.</div>}</div><div className="overflow-hidden rounded-xl border border-[#dce7e8]"><div className="grid grid-cols-[1fr_.75fr_2fr] gap-3 border-b border-[#e3ecee] bg-[#f7fafa] px-4 py-3 font-mono text-[9px] uppercase tracking-[.1em] text-[#91a4a8]"><span>Field</span><span>Result</span><span>Evidence</span></div>{item.analysis.fieldFindings.map((finding) => <div key={finding.field} className={`grid grid-cols-[1fr_.75fr_2fr] gap-3 border-b border-[#edf2f3] px-4 py-3 last:border-0 ${finding.status === 'suspicious' ? 'bg-[#fff4f2]' : ''}`}><div><div className="text-[11px] font-bold text-[#415e65]">{finding.field}</div>{finding.referenceValue && <div className="mt-1 font-mono text-[9px] text-[#9aabad]">REF / {finding.referenceValue}</div>}</div><div><StatusPill status={finding.status === 'pass' ? 'passed' : finding.status === 'suspicious' ? 'failed' : 'review'}>{finding.status === 'pass' ? 'Consistent' : finding.status === 'suspicious' ? 'Suspicious' : 'Unavailable'}</StatusPill><div className="mt-1 font-mono text-[9px] text-[#82969b]">{finding.score}%</div></div><div className="text-[10px] leading-relaxed text-[#70868c]">{finding.detail}</div></div>)}</div></div><div className="mt-4 rounded-lg bg-[#f0f6f6] p-3 font-mono text-[9px] leading-relaxed text-[#71878c]">METHOD / {item.analysis.method}</div></section>}<div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr]"><section className="rounded-2xl border border-[#d6e2e4] bg-white p-6 shadow-quiet md:p-7"><div className="mb-5 flex items-center justify-between"><div><div className="font-mono text-[10px] uppercase tracking-[.15em] text-[#4a9e95]">Explainability layer</div><h2 className="mt-1 text-[18px] font-extrabold tracking-[-.03em] text-[#2c444b]">Evidence modules</h2></div><span className="font-mono text-[10px] text-[#9aabad]">{item.modules.length} CHECKS</span></div><div className="grid gap-3 sm:grid-cols-2">{item.modules.map((module) => <ModuleCard key={module.name} module={module}/>)}</div></section><section className="rounded-2xl border border-[#d6e2e4] bg-white p-6 shadow-quiet md:p-7"><div className="mb-5 flex items-center gap-2"><BookOpen size={17} className="text-[#3c9c91]"/><div><div className="font-mono text-[10px] uppercase tracking-[.15em] text-[#4a9e95]">Source record</div><h2 className="mt-1 text-[18px] font-extrabold tracking-[-.03em] text-[#2c444b]">Document & identity data</h2></div></div><div className="grid grid-cols-2 gap-x-6 gap-y-4">{[['Passport number', item.passportNumber], ['Date of birth', item.dateOfBirth], ['Issue date', item.issueDate], ['Expiry date', item.expiryDate], ['Reference match', `${item.consistency.toFixed(1)}%`], ['Issuing country', item.metadata.issuingCountry]].map(([key, value]) => <div key={key}><div className="font-mono text-[9px] uppercase tracking-[.1em] text-[#9aaeb2]">{key}</div><div className="mt-1 text-[12px] font-semibold text-[#526c73]">{value}</div></div>)}</div><div className="mt-6 border-t border-[#e5edef] pt-5"><div className="mb-2 font-mono text-[9px] uppercase tracking-[.12em] text-[#9aaeb2]">Reference MRZ</div>{item.mrzFields.map((line) => <div key={line} className="overflow-hidden whitespace-nowrap rounded bg-[#f3f7f7] px-3 py-2 font-mono text-[9px] tracking-[.07em] text-[#658187]">{line}</div>)}</div><div className="mt-5 rounded-lg bg-[#f0f6f6] p-3 text-[10px] leading-relaxed text-[#71878c]"><div className="flex items-start gap-2"><Info size={14} className="mt-0.5 shrink-0 text-[#5b9895]"/><span>The dataset screening result is based only on the documents supplied with this prototype; it is not a live government or watchlist service.</span></div>{item.analysis && <div className="mt-3 border-t border-[#dce7e8] pt-3 font-mono text-[9px]"><div>DOC HASH / {shortHash(item.documentHash ?? item.analysis.documentHash)}</div><div className="mt-1">PRIVATE LEDGER / {item.analysis.auditHash ? item.analysis.auditHash.slice(0,24) + '...' : 'legacy record'}</div></div>}</div></section></div></div>;
}

function MyDataPage() {
  const [records,setRecords]=useState<import('@/types/api').Passport[]>([]); const [loading,setLoading]=useState(true); const [error,setError]=useState(''); const [saved,setSaved]=useState(false);
  const [form,setForm]=useState({personName:'',passportNumber:'',nationality:'',dateOfBirth:'',issueDate:'',expiryDate:'',issuingCountry:''});
  const load=()=>passportApi.list({page:1,pageSize:100}).then(r=>setRecords(r.items)).catch(e=>setError(e instanceof Error?e.message:'Unable to load passport records.')).finally(()=>setLoading(false));
  useEffect(()=>{load();},[]);
  const addRecord=async(e:ChangeEvent<HTMLFormElement>)=>{e.preventDefault();setError('');setSaved(false);try{await passportApi.create({passportNumber:form.passportNumber,fullName:form.personName,dateOfBirth:form.dateOfBirth||null,nationality:form.nationality||null,issueDate:form.issueDate||null,expiryDate:form.expiryDate||null,issuingCountry:form.issuingCountry||null,status:'ACTIVE'});setForm({personName:'',passportNumber:'',nationality:'',dateOfBirth:'',issueDate:'',expiryDate:'',issuingCountry:''});setSaved(true);await load();}catch(e){setError(e instanceof Error?e.message:'Could not save passport record.');}};
  const remove=async(id:string)=>{try{await passportApi.remove(id);await load();}catch(e){setError(e instanceof Error?e.message:'Could not delete passport record.');}};
  return <div className="mx-auto max-w-[1320px] px-5 py-8 md:px-10 md:py-10"><PageTitle eyebrow="Central PostgreSQL database" title="Passport dataset" description="Passport records are shared across all authorized IdentityShield officers and administrators through the central Express API."/>
    <form onSubmit={addRecord} className="mb-7 rounded-2xl border border-[#d6e2e4] bg-white p-5 shadow-quiet md:p-7"><div className="flex items-center gap-2"><Database size={18} className="text-[#319c8d]"/><h2 className="text-[16px] font-extrabold text-[#304b52]">Add passport to database</h2></div><p className="mt-1 text-[11px] text-[#789097]">New records are stored in PostgreSQL and immediately become visible to other authorized users.</p><div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{([['personName','Traveller name'],['passportNumber','Passport number'],['nationality','Nationality'],['issuingCountry','Issuing country'],['dateOfBirth','Date of birth'],['issueDate','Issue date'],['expiryDate','Expiry date']] as const).map(([key,label])=><label key={key} className="text-[10px] font-bold uppercase tracking-[.08em] text-[#71878c]">{label}<input required={key==='personName'||key==='passportNumber'} type={key==='dateOfBirth'||key==='issueDate'||key==='expiryDate'?'date':'text'} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})} className="mt-1 h-10 w-full rounded-lg border border-[#d1dfe1] bg-[#f8fbfb] px-3 text-[12px] normal-case tracking-normal text-[#344d54] outline-none focus:border-[#62b9ae]"/></label>)}</div>{error&&<div className="mt-3 rounded-lg bg-[#fff1ef] px-3 py-2 text-[10px] text-[#a43d39]">{error}</div>}{saved&&<div className="mt-3 rounded-lg bg-[#e8f7f3] px-3 py-2 text-[10px] text-[#19756c]">Passport record added to central PostgreSQL.</div>}<button type="submit" className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-[#226e69] px-4 text-[11px] font-bold text-white"><Upload size={14}/> Add to database</button></form>
    <div className="mb-6 flex items-start gap-3 rounded-lg border border-[#b9dfd8] bg-[#ecf8f5] px-4 py-3 text-[11px] text-[#4d7774]"><Database size={16} className="mt-0.5 shrink-0 text-[#319c8d]"/><span><strong className="text-[#37625f]">{loading?'Loading…':records.length} passport records</strong> are shared from the central database.</span></div>
    {records.length===0&&!loading?<div className="grid min-h-[240px] place-items-center rounded-2xl border border-dashed border-[#c9dadd] bg-[#f8fbfb] text-[11px] text-[#81959a]">No passport records found.</div>:<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{records.map(record=><article key={record.id} className="overflow-hidden rounded-2xl border border-[#d6e2e4] bg-white p-5 shadow-quiet"><div className="flex items-center justify-between"><span className="font-mono text-[9px] uppercase tracking-[.12em] text-[#91a4a8]">Passport record</span><button onClick={()=>remove(record.id)} type="button" className="text-[9px] font-bold text-[#a43d39]">Delete</button></div><h3 className="mt-3 text-[14px] font-extrabold text-[#334e55]">{record.fullName}</h3><div className="mt-3 grid grid-cols-2 gap-3">{[['Passport',record.passportNumber],['Nationality',record.nationality||'—'],['DOB',record.dateOfBirth||'—'],['Expiry',record.expiryDate||'—'],['Issued by',record.issuingCountry||'—'],['Created',formatDate(record.createdAt)]].map(([k,v])=><div key={k}><div className="font-mono text-[8px] uppercase text-[#9aabad]">{k}</div><div className="mt-1 text-[10px] font-semibold text-[#5a747a]">{v}</div></div>)}</div></article>)}</div>}
  </div>;
}

function PublicHome() {
  return <div className="min-h-[100dvh] bg-[#edf4f5] px-5 py-6 text-[#243940] md:px-10 md:py-8">
    <div className="mx-auto flex max-w-[1200px] items-center justify-between"><IconMark/><div className="flex items-center gap-2"><Link href="/sign-in" className="rounded-lg px-3 py-2 text-[12px] font-bold text-[#42666c] hover:bg-white/70">Sign in</Link><Link href="/sign-up" className="rounded-lg bg-[#226e69] px-4 py-2.5 text-[12px] font-bold text-white shadow-[0_7px_16px_rgba(34,110,105,.2)] hover:bg-[#185c58]">Create account</Link></div></div>
    <div className="mx-auto grid min-h-[calc(100dvh-110px)] max-w-[1200px] items-center gap-12 py-14 lg:grid-cols-[1.1fr_.9fr]">
      <div className="reveal"><div className="mb-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[.2em] text-[#4a9e95]"><span className="size-1.5 rounded-full bg-[#42bca9]"/> Officer verification console</div><h1 className="max-w-[650px] text-[42px] font-extrabold leading-[1.02] tracking-[-.06em] text-[#20343b] md:text-[66px]">Trust every signal before you make a decision.</h1><p className="mt-6 max-w-[510px] text-[15px] leading-relaxed text-[#71858b]">IdentityShield brings passport evidence, document integrity, and person authenticity into one explainable review workspace.</p><div className="mt-8 flex flex-wrap items-center gap-3"><Link href="/sign-up" className="inline-flex items-center gap-2 rounded-lg bg-[#226e69] px-5 py-3 text-[12px] font-bold text-white shadow-[0_8px_18px_rgba(34,110,105,.2)] hover:bg-[#185c58]">Create officer account <ArrowUpRight size={15}/></Link><Link href="/sign-in" className="rounded-lg border border-[#cbdcde] bg-white px-5 py-3 text-[12px] font-bold text-[#4c6c73] hover:border-[#79bcb4]">Sign in to workspace</Link></div><p className="mt-7 font-mono text-[10px] uppercase tracking-[.12em] text-[#91a4a8]">Demonstration environment · training data only</p></div>
      <div className="reveal reveal-delay-2 rounded-2xl border border-[#d6e2e4] bg-white p-5 shadow-[0_24px_70px_rgba(18,55,60,.1)] md:p-7"><div className="mb-6 flex items-start justify-between border-b border-[#e5edef] pb-5"><div><div className="font-mono text-[10px] uppercase tracking-[.15em] text-[#4a9e95]">Protected workspace</div><h2 className="mt-2 text-[21px] font-extrabold tracking-[-.04em] text-[#2a4047]">IdentityShield access</h2></div><div className="grid size-11 place-items-center rounded-xl bg-[#e2f3ef] text-[#238e80]"><LockKeyhole size={20}/></div></div><div className="space-y-3">{['Reference matching', 'Photo integrity', 'Identity fields', 'Dataset screening'].map((label, index) => <div key={label} className="flex items-center gap-3 rounded-lg bg-[#f5f9f9] px-3 py-3"><span className="grid size-6 place-items-center rounded-full bg-[#dff3ed] font-mono text-[9px] text-[#238879]">0{index + 1}</span><span className="flex-1 text-[11px] font-semibold text-[#4f6970]">{label}</span><span className="font-mono text-[9px] uppercase tracking-[.08em] text-[#3f9084]">Ready</span></div>)}</div><div className="mt-6 rounded-lg bg-[#f0f6f6] p-3 text-[10px] leading-relaxed text-[#71878c]"><Info size={14} className="mr-2 inline text-[#5b9895]"/> Sign in to upload passports, review dataset matches, and record officer decisions.</div></div>
    </div>
  </div>;
}

function AuthCard({ mode }: { mode: 'sign-in'|'sign-up' }) {
  const [, setLocation] = useLocation();
  const [name,setName]=useState(''); const [email,setEmail]=useState(''); const [password,setPassword]=useState(''); const [error,setError]=useState(''); const [loading,setLoading]=useState(false);
  const submit=async(e:React.FormEvent)=>{ e.preventDefault(); setError('');
    if(mode==='sign-up') { setError('Officer accounts are provisioned by an IdentityShield administrator. Please use Sign in after your account has been created.'); return; }
    if(!email || !password){ setError('Enter your email and password.'); return; }
    setLoading(true);
    try {
      const result=await authApi.login(email,password);
      setAccount({ name: result.user.name, email: result.user.email, role: result.user.role, createdAt: result.user.createdAt });
      setLocation('/workspace');
    } catch(err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Check your credentials or backend connection.');
    } finally { setLoading(false); }
  };
  return <div className="w-full max-w-[440px] rounded-2xl border border-[#d6e2e4] bg-white p-7 shadow-[0_24px_70px_rgba(18,55,60,.12)]"><IconMark compact={false}/><h1 className="mt-8 text-[25px] font-extrabold tracking-[-.04em] text-[#243940]">{mode==='sign-in'?'Welcome back':'Officer account'}</h1><p className="mt-2 text-[12px] text-[#71858b]">{mode==='sign-in'?'Sign in through the IdentityShield backend.':'Officer accounts are created and managed by an IdentityShield administrator.'}</p>{mode==='sign-up' ? <div className="mt-7 rounded-xl border border-[#dce8e8] bg-[#f7fafb] p-4 text-[11px] leading-relaxed text-[#667f85]">For security, self-registration is disabled. Ask an administrator to provision your officer account, then return here to sign in.</div> : <form onSubmit={submit} className="mt-7 space-y-4"><label className="block text-[10px] font-bold uppercase tracking-[.08em] text-[#71878c]">Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-[#d1dfe1] bg-[#f7fafa] px-3 text-[12px] outline-none"/></label><label className="block text-[10px] font-bold uppercase tracking-[.08em] text-[#71878c]">Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-[#d1dfe1] bg-[#f7fafa] px-3 text-[12px] outline-none"/></label>{error&&<div className="rounded-lg bg-[#fff1ef] px-3 py-2 text-[10px] text-[#a43d39]">{error}</div>}<button disabled={loading} className="h-11 w-full rounded-lg bg-[#226e69] text-[12px] font-bold text-white disabled:cursor-wait disabled:opacity-60">{loading?'Signing in…':'Sign in'}</button></form>}{mode==='sign-in' && !error && <div className="mt-5 text-[10px] text-[#8a9da1]">Authentication is server-backed. No password is stored in the browser.</div>}<button onClick={()=>setLocation(mode==='sign-in'?'/sign-up':'/sign-in')} className="mt-5 text-[11px] font-bold text-[#226e69]">{mode==='sign-in'?'Need an account? Contact an administrator':'Already have an account? Sign in'}</button></div>;
}
function SignInPage(){ return <div className="flex min-h-[100dvh] items-center justify-center bg-[#edf4f5] px-4 py-10"><AuthCard mode="sign-in"/></div>; }
function SignUpPage(){ return <div className="flex min-h-[100dvh] items-center justify-center bg-[#edf4f5] px-4 py-10"><AuthCard mode="sign-up"/></div>; }
function HomeRedirect(){ return getAccount()?<Redirect to="/workspace"/>:<PublicHome/>; }
function Protected({ children }: { children: ReactNode }) { return getAccount()?<>{children}</>:<Redirect to="/"/>; }
function ProtectedShell({ children }: { children: ReactNode }) { return <Protected><Shell>{children}</Shell></Protected>; }
function ProtectedAdmin({ children }: { children: ReactNode }) { const account=getAccount(); return account?.role === 'ADMIN' ? <ProtectedShell>{children}</ProtectedShell> : <Redirect to="/workspace"/>; }
function NotFoundPage(){ return <div className="mx-auto max-w-[900px] px-5 py-16 md:px-10"><div className="rounded-2xl border border-[#d6e2e4] bg-white p-8 text-center shadow-quiet"><div className="font-mono text-[10px] uppercase tracking-[.18em] text-[#4a9e95]">404 / Route not found</div><h1 className="mt-3 text-[26px] font-extrabold text-[#263f46]">This IdentityShield page does not exist.</h1><p className="mx-auto mt-2 max-w-md text-[12px] leading-relaxed text-[#789097]">Return to the workspace or use the navigation to continue.</p><Link href="/workspace" className="mt-6 inline-flex rounded-lg bg-[#226e69] px-5 py-3 text-[11px] font-bold text-white">Back to workspace</Link></div></div>; }

function AuthLoading() {
  return <div className="grid min-h-[100dvh] place-items-center bg-[#edf4f5] font-mono text-[11px] text-[#5e7b81]">Checking IdentityShield session…</div>;
}

function Router() {
  const [location] = useLocation();
  const [history, setHistory] = useState<Verification[]>([]);
  const [newOpen, setNewOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  const isPublicRoute = location === '/sign-in' || location.startsWith('/sign-in/') ||
    location === '/sign-up' || location.startsWith('/sign-up/');

  useEffect(() => {
    let cancelled = false;

    const finishAuthCheck = () => {
      if (!cancelled) {
        setAccount(null);
        setAuthChecked(true);
      }
    };

    // Never block the public sign-in/sign-up UI on the auth API.
    // Protected routes wait for this check before redirecting.
    const timeout = window.setTimeout(() => {
      finishAuthCheck();
    }, 5000);

    authApi.me()
      .then((user) => {
        if (cancelled) return;
        setAccount({
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
        });
        setAuthChecked(true);
      })
      .catch(() => {
        finishAuthCheck();
      })
      .finally(() => {
        window.clearTimeout(timeout);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, []);

  useEffect(() => {
    if (!authChecked || !getAccount()) return;

    let cancelled = false;

    verificationApi
      .list({ page: 1, pageSize: 50 })
      .then((result) => {
        if (!cancelled) {
          setHistory(result.items.map(backendVerificationToUi));
        }
      })
      .catch(() => {
        if (!cancelled) setHistory([]);
      });

    return () => {
      cancelled = true;
    };
  }, [authChecked]);

  useEffect(() => {
    if (!authChecked || !getAccount()) return;

    const socket = connectSocket();

    const refresh = () => {
      verificationApi
        .list({ page: 1, pageSize: 50 })
        .then((result) => setHistory(result.items.map(backendVerificationToUi)))
        .catch(() => {});
    };

    socket.on('verification.created', refresh);
    socket.on('verification.updated', refresh);
    socket.on('passport.created', refresh);
    socket.on('passport.updated', refresh);

    return () => {
      socket.off('verification.created', refresh);
      socket.off('verification.updated', refresh);
      socket.off('passport.created', refresh);
      socket.off('passport.updated', refresh);
      disconnectSocket();
    };
  }, [authChecked]);

  const addCase = async (_item: Verification) => {
    setNewOpen(false);

    try {
      const result = await verificationApi.list({ page: 1, pageSize: 50 });
      setHistory(result.items.map(backendVerificationToUi));
    } catch {
      // The created verification is already persisted by the backend.
      // Realtime/history refresh can retry on the next navigation.
    }
  };

  const decide = async (id: string, decision: Exclude<Decision, null>) => {
    const apiDecision =
      decision === 'approved'
        ? 'CLEAR'
        : decision === 'referred'
          ? 'REVIEW'
          : 'REJECTED';

    try {
      const updated = await verificationApi.setDecision(id, apiDecision);
      setHistory((current) =>
        current.map((item) =>
          item.id === id ? backendVerificationToUi(updated) : item
        )
      );
    } catch {
      // Keep the existing persisted UI state if the update fails.
    }
  };

  // Public authentication pages must render immediately, even when /api/auth/me
  // returns 401 for a logged-out browser.
  if (isPublicRoute) {
    return (
      <Switch>
        <Route path="/sign-in/*?" component={SignInPage} />
        <Route path="/sign-up/*?" component={SignUpPage} />
      </Switch>
    );
  }

  // Do not redirect protected routes until the server session check finishes.
  if (!authChecked) {
    return <AuthLoading />;
  }

  return (
    <Switch>
      <Route path="/">
        <HomeRedirect />
      </Route>

      <Route path="/workspace">
        <ProtectedShell>
          <Workspace history={history} onNew={() => setNewOpen(true)} />
          {newOpen && (
            <NewVerification
              onClose={() => setNewOpen(false)}
              onComplete={addCase}
            />
          )}
        </ProtectedShell>
      </Route>

      <Route path="/history">
        <ProtectedShell>
          <HistoryPage history={history} />
        </ProtectedShell>
      </Route>

      <Route path="/my-data">
        <ProtectedShell>
          <MyDataPage />
        </ProtectedShell>
      </Route>

      <Route path="/report/:id">
        <ProtectedShell>
          <ReportPage history={history} onDecision={decide} />
        </ProtectedShell>
      </Route>

      <Route path="/admin">
        <ProtectedAdmin>
          <AdminDashboardPage />
        </ProtectedAdmin>
      </Route>

      <Route path="/admin/users">
        <ProtectedAdmin>
          <AdminUsersPage />
        </ProtectedAdmin>
      </Route>

      <Route path="/admin/passports">
        <ProtectedAdmin>
          <AdminPassportsPage />
        </ProtectedAdmin>
      </Route>

      <Route path="/admin/audit-logs">
        <ProtectedAdmin>
          <AdminAuditLogsPage />
        </ProtectedAdmin>
      </Route>

      <Route>
        <NotFoundPage />
      </Route>
    </Switch>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) { const [location] = useLocation(); return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>; }
function App() {
  return <WouterRouter base={basePath}><QueryClientProvider client={queryClient}><TooltipProvider><RoutedErrorBoundary><Router/></RoutedErrorBoundary></TooltipProvider><Toaster/></QueryClientProvider></WouterRouter>;
}
export default App;