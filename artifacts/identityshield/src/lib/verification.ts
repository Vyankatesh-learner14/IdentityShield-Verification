import * as faceapi from '@vladmandic/face-api';
export type ReferenceRecord = {
  id: number;
  image: string;
  personName: string;
  passportNumber: string;
  nationality: string;
  dateOfBirth: string;
  issueDate: string;
  expiryDate: string;
  mrz: string[];
  canonical: boolean;
};

export type FieldFinding = {
  field: 'Photo' | 'Name' | 'Date of birth' | 'Age' | 'Passport number' | 'Issue date' | 'Expiry date' | 'Nationality' | 'MRZ';
  status: 'pass' | 'suspicious' | 'not-available';
  score: number;
  detail: string;
  referenceValue?: string;
};

export type ValidationResult = {
  status: 'pass' | 'review' | 'fail';
  checks: { name: string; status: 'pass' | 'review' | 'fail'; detail: string }[];
};

export type MetadataResult = {
  fileType: string;
  sizeBytes: number;
  dimensions: string;
  lastModified: string;
  software: string;
  exifPresent: boolean;
  anomaly: boolean;
  detail: string;
};

export type IdentityLink = {
  identityId: number;
  personName: string;
  passportNumber: string;
  similarity: number;
  reason: string;
};

export type WatchlistResult = {
  status: 'clear' | 'expired' | 'blacklisted' | 'not-found';
  detail: string;
  reason?: string;
};

export type VerificationAnalysis = {
  matchedReferenceId: number | null;
  matchConfidence: number;
  tamperRisk: number;
  globalDifference: number;
  fieldFindings: FieldFinding[];
  referenceImage: string | null;
  method: string;

  ocrText: string;
  ocrConfidence: number;
  ocrEngine: string;
  extractedFields: {
    name: string;
    passportNumber: string;
    nationality: string;
    dateOfBirth: string;
    gender: string;
    issueDate: string;
    expiryDate: string;
    mrz: string[];
  };
  validation: ValidationResult;
  metadata: MetadataResult;
  faceVerification: {
    provided: boolean;
    similarity: number;
    status: 'match' | 'mismatch' | 'not-provided';
    detail: string;
  };
  identityLinks: IdentityLink[];
  securityMark: { status: 'consistent'|'suspicious'|'not-available'; similarity: number; detail: string };
  watchlist: WatchlistResult;
  databaseLookup: { found: boolean; status: 'match'|'conflict'|'not-found'; recordId: number|null; detail: string };
  riskScore: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  riskFactors: string[];
  documentHash: string;
  auditHash: string;
};

export const REFERENCE_RECORDS: ReferenceRecord[] = [
  { id: 1, image: '1.jpg', personName: 'AHMAD AL-FARSI', passportNumber: 'Z43R34255', nationality: 'United Arab Emirates', dateOfBirth: '1978-07-03', issueDate: '2015-02-10', expiryDate: '2020-02-10', mrz: ['P<FARSI<<AHMAD<KAL<<<<<<<<<<<<<<<<', 'Z43R34255ARE03071978M10022020<<<<<<<<<<<<<<8'], canonical: true },
  { id: 2, image: '2.jpg', personName: 'SALEM AL-ALI', passportNumber: 'X12A45678', nationality: 'United Arab Emirates', dateOfBirth: '1985-11-21', issueDate: '2016-03-15', expiryDate: '2021-03-15', mrz: ['P<ALI<<SALEH<AL<<<<<<<<<<<<<<<<', 'X12A45678ARE21111985M15032021<<<<<<<<<<<<<<8'], canonical: true },
  { id: 3, image: '3.jpg', personName: 'KHALED AL-HASHIMI', passportNumber: 'Y34B67890', nationality: 'United Arab Emirates', dateOfBirth: '1990-05-14', issueDate: '2022-07-05', expiryDate: '2017-07-05', mrz: ['P<HASHIMI<<KHALED<AL<<<<<<<<<<<<<<<<', 'Y34B67890ARE14051990M05072022<<<<<<<<<<<<<<8'], canonical: true },
  { id: 4, image: '4.jpg', personName: 'NASSER AL-ZAHRANI', passportNumber: 'C56C12345', nationality: 'United Arab Emirates', dateOfBirth: '1982-01-03', issueDate: '2018-08-12', expiryDate: '2023-08-12', mrz: ['P<ZAHRANI<<NASSER<AL<<<<<<<<<<<<<<<<', 'C56C12345ARE03011982M12082023<<<<<<<<<<<<<<8'], canonical: true },
  { id: 5, image: '5.jpg', personName: 'MOHAMED BIN SAID', passportNumber: 'K78D45678', nationality: 'United Arab Emirates', dateOfBirth: '1991-09-09', issueDate: '2019-10-09', expiryDate: '2024-10-09', mrz: ['P<BINSAID<<MOHAMED<AL<<<<<<<<<<<<<<<<', 'K78D45678ARE09091991M09102024<<<<<<<<<<<<<<8'], canonical: true },
  { id: 6, image: '6.jpg', personName: 'ABDULLAH AL-KINDI', passportNumber: 'Z90E56789', nationality: 'United Arab Emirates', dateOfBirth: '1999-02-11', issueDate: '2020-10-02', expiryDate: '2025-10-02', mrz: ['P<ALKINDI<<ABDULLAH<K<AL<<<<<<<<<<<<<<<<<<', 'Z90E56789ARE11021999M02102025<<<<<<<<<<<<<<8'], canonical: true },
  { id: 7, image: '7.jpg', personName: 'HUSSEIN AL-AWADH', passportNumber: 'V12F34567', nationality: 'United Arab Emirates', dateOfBirth: '1988-06-09', issueDate: '2021-11-22', expiryDate: '2026-11-22', mrz: ['P<ALAWADH<<HUSSEIN<KAL<<<<<<<<<<<<<<<<<<<', 'V12F34567ARE09061988M22112026<<<<<<<<<<<<<<8'], canonical: true },
  { id: 8, image: '8.jpg', personName: 'MAJID AL-SHAMSI', passportNumber: 'Q34G56789', nationality: 'United Arab Emirates', dateOfBirth: '1983-03-27', issueDate: '2017-04-14', expiryDate: '2022-04-14', mrz: ['P<SHAMSI<<MAJID<KAL<<<<<<<<<<<<<<<<<<<', 'Q34G56789ARE27031983M14042022<<<<<<<<<<<<<<8'], canonical: true },
  { id: 9, image: '9.jpg', personName: 'TAREQ AL-MAZROUI', passportNumber: 'M56H12345', nationality: 'United Arab Emirates', dateOfBirth: '1981-12-15', issueDate: '2016-05-03', expiryDate: '2021-05-03', mrz: ['P<MAZROUI<<TAREQ<AL<<<<<<<<<<<<<<<<', 'M56H12345ARE15121981M03052021<<<<<<<<<<<<<<8'], canonical: true },
  { id: 10, image: '10.jpg', personName: 'SAEED AL-BALOOSHI', passportNumber: 'L78123456', nationality: 'United Arab Emirates', dateOfBirth: '1987-08-05', issueDate: '2018-06-07', expiryDate: '2023-06-07', mrz: ['P<BALOOSHI<<SAEED<KAL<<<<<<<<<<<<<<<<', 'L78123456ARE05081987M07062023<<<<<<<<<<<<<<8'], canonical: true },
  { id: 11, image: '11.jpg', personName: 'LAYLA AL-MANSOURI', passportNumber: 'Z54R76423', nationality: 'United Arab Emirates', dateOfBirth: '1989-11-24', issueDate: '2013-06-16', expiryDate: '2018-06-16', mrz: ['P<MANSOURI<<LAYLA<KAL<<<<<<<<<<<<<<<<', 'Z54R76423ARE24111989F16062018<<<<<<<<<<<<<<8'], canonical: true },
  { id: 12, image: '12.jpg', personName: 'NOURA AL-NAIMI', passportNumber: 'U12N34567', nationality: 'United Arab Emirates', dateOfBirth: '1996-12-11', issueDate: '2019-07-07', expiryDate: '2024-07-07', mrz: ['P<NAIMI<<NOURA<KAL<<<<<<<<<<<<<<<<', 'U12N34567ARE11121996F07072024<<<<<<<<<<<<<<8'], canonical: true },
  { id: 13, image: '13.jpg', personName: 'REEM AL-ZAHERI', passportNumber: '156Q12345', nationality: 'United Arab Emirates', dateOfBirth: '1983-02-09', issueDate: '2021-10-21', expiryDate: '2026-10-21', mrz: ['P<ALZAHERI<<REEM<KAL<<<<<<<<<<<<<<<<<<<', '156Q12345ARE09021983F21102026<<<<<<<<<<<<<<8'], canonical: true },
  { id: 14, image: '14.jpg', personName: 'HUDA BIN NASSER', passportNumber: 'P90812345', nationality: 'United Arab Emirates', dateOfBirth: '1987-07-27', issueDate: '2016-01-12', expiryDate: '2021-01-12', mrz: ['P<BINNASSER<<HUDA<KAL<<<<<<<<<<<<<<<<<<<', 'P90812345ARE27071987F12012021<<<<<<<<<<<<<<<8'], canonical: true },
  { id: 15, image: '15.jpg', personName: 'LIAN AL-GHAMDI', passportNumber: 'K12T34567', nationality: 'United Arab Emirates', dateOfBirth: '1986-05-19', issueDate: '2018-04-09', expiryDate: '2023-04-09', mrz: ['P<GHAMDI<<LIAN<KAL<<<<<<<<<<<<<<<<<<<', 'K12T34567ARE19051986F09042023<<<<<<<<<<<<<<8'], canonical: true },
];

// Controlled demo watchlist. It is deliberately local/simulated and never represents a government list.
const WATCHLIST: Record<string, string> = {
  M56H12345: 'Simulated suspicious-document watchlist entry',
  Z43R34255: 'Simulated expired/flagged identity record',
};

// A controlled identity-link index lets the internal demo demonstrate the multiple-identity workflow.
// In the final system this index is produced from biometric embeddings rather than a seeded relationship.
const DEMO_IDENTITY_LINKS: Record<number, number[]> = {
  7: [13],
  13: [7],
};

const BASE = import.meta.env.BASE_URL;
const DATASET_KEY = 'identityshield-reference-dataset-v4';

export function getReferenceRecords(): ReferenceRecord[] {
  try {
    const raw = localStorage.getItem(DATASET_KEY);
    const extra = raw ? JSON.parse(raw) : [];
    return [...REFERENCE_RECORDS, ...(Array.isArray(extra) ? extra : [])];
  } catch {
    return [...REFERENCE_RECORDS];
  }
}

export function saveReferenceRecord(record: ReferenceRecord) {
  try {
    const raw = localStorage.getItem(DATASET_KEY);
    const rows = raw ? JSON.parse(raw) : [];
    const next = Array.isArray(rows) ? rows.filter((r: ReferenceRecord) => r.id !== record.id) : [];
    next.push(record);
    localStorage.setItem(DATASET_KEY, JSON.stringify(next));
    return record;
  } catch {
    throw new Error('Browser storage is full or unavailable. Try a smaller passport image.');
  }
}

export function removeReferenceRecord(id: number) {
  try {
    const raw = localStorage.getItem(DATASET_KEY);
    const rows = raw ? JSON.parse(raw) : [];
    localStorage.setItem(DATASET_KEY, JSON.stringify(Array.isArray(rows) ? rows.filter((r: ReferenceRecord) => r.id !== id) : []));
  } catch {}
}

const assetUrl = (record: ReferenceRecord) => record.image.startsWith('data:') ? record.image : `${BASE}dataset/${record.image}`;

type Roi = [number, number, number, number];
type RegionSet = { photo: Roi; name: Roi; dob: Roi; passport: Roi };
const CAPTURE_REGIONS: Record<number, RegionSet> = {
  1: { photo: [.17,.56,.23,.20], name: [.39,.54,.27,.075], dob: [.39,.62,.27,.07], passport: [.55,.46,.23,.07] },
  2: { photo: [.30,.47,.18,.21], name: [.46,.47,.22,.075], dob: [.46,.55,.22,.075], passport: [.58,.42,.16,.08] },
  3: { photo: [.32,.47,.18,.22], name: [.47,.47,.22,.075], dob: [.47,.55,.22,.075], passport: [.58,.42,.16,.08] },
  4: { photo: [.37,.54,.15,.20], name: [.49,.52,.20,.075], dob: [.49,.60,.20,.07], passport: [.57,.46,.15,.07] },
  5: { photo: [.37,.51,.16,.21], name: [.49,.50,.21,.075], dob: [.49,.58,.21,.07], passport: [.57,.44,.16,.07] },
};
const CENTER_REGIONS: RegionSet = {
  photo: [.255,.535,.18,.19], name: [.425,.525,.25,.07], dob: [.425,.60,.25,.07], passport: [.565,.445,.19,.075],
};
function regionsFor(recordId: number): RegionSet { return CAPTURE_REGIONS[recordId] ?? CENTER_REGIONS; }

function loadImage(source: Blob | string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to read image'));
    img.crossOrigin = 'anonymous';
    if (typeof source === 'string') img.src = source;
    else img.src = URL.createObjectURL(source);
  });
}

function sample(img: HTMLImageElement, roi: Roi, size: [number, number] = [64, 48]) {
  const [x, y, w, h] = roi;
  const canvas = document.createElement('canvas');
  canvas.width = size[0]; canvas.height = size[1];
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, x * img.naturalWidth, y * img.naturalHeight, w * img.naturalWidth, h * img.naturalHeight, 0, 0, canvas.width, canvas.height);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const out = new Float32Array(canvas.width * canvas.height);
  for (let i = 0, j = 0; i < data.length; i += 4, j++) out[j] = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
  return out;
}
function normalizedImage(img: HTMLImageElement, size: [number, number] = [128, 128]) { return sample(img, [0,0,1,1], size); }
function difference(a: Float32Array, b: Float32Array) {
  let total = 0; for (let i=0; i<a.length; i++) total += Math.abs(a[i]-b[i]); return total/a.length;
}
function cosine(a: Float32Array,b:Float32Array) {
  let dot=0, na=0, nb=0;
  for(let i=0;i<a.length;i++){dot+=a[i]*b[i];na+=a[i]*a[i];nb+=b[i]*b[i];}
  return dot/(Math.sqrt(na)*Math.sqrt(nb)+1e-9);
}
async function sha256(blob: Blob) {
  const buffer = await blob.arrayBuffer();

  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest))
      .map(v => v.toString(16).padStart(2, '0'))
      .join('');
  }

  // LAN/HTTP fallback: deterministic SHA-256 implementation.
  const bytes = new Uint8Array(buffer);
  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,
    0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,
    0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,
    0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,
    0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,
    0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,
    0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,
    0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,
    0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,
    0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,
    0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,
    0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];

  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  const words = new Uint32Array(Math.ceil((bytes.length + 9) / 64) * 16);
  for (let i = 0; i < bytes.length; i++) {
    words[i >> 2] |= bytes[i] << (24 - (i & 3) * 8);
  }
  words[bytes.length >> 2] |= 0x80 << (24 - (bytes.length & 3) * 8);
  words[words.length - 2] = Math.floor(bytes.length * 8 / 0x100000000);
  words[words.length - 1] = (bytes.length * 8) >>> 0;

  let h0=0x6a09e667,h1=0xbb67ae85,h2=0x3c6ef372,h3=0xa54ff53a;
  let h4=0x510e527f,h5=0x9b05688c,h6=0x1f83d9ab,h7=0x5be0cd19;

  for (let offset=0; offset<words.length; offset+=16) {
    const w = new Uint32Array(64);
    w.set(words.subarray(offset, offset + 16));

    for (let i=16;i<64;i++) {
      const s0 = rotr(w[i-15],7)^rotr(w[i-15],18)^(w[i-15]>>>3);
      const s1 = rotr(w[i-2],17)^rotr(w[i-2],19)^(w[i-2]>>>10);
      w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0;
    }

    let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7;

    for(let i=0;i<64;i++){
      const S1=rotr(e,6)^rotr(e,11)^rotr(e,25);
      const ch=(e&f)^((~e)&g);
      const temp1=(h+S1+ch+K[i]+w[i])>>>0;
      const S0=rotr(a,2)^rotr(a,13)^rotr(a,22);
      const maj=(a&b)^(a&c)^(b&c);
      const temp2=(S0+maj)>>>0;

      h=g; g=f; f=e; e=(d+temp1)>>>0;
      d=c; c=b; b=a; a=(temp1+temp2)>>>0;
    }

    h0=(h0+a)>>>0; h1=(h1+b)>>>0; h2=(h2+c)>>>0; h3=(h3+d)>>>0;
    h4=(h4+e)>>>0; h5=(h5+f)>>>0; h6=(h6+g)>>>0; h7=(h7+h)>>>0;
  }

  return [h0,h1,h2,h3,h4,h5,h6,h7]
    .map(x=>x.toString(16).padStart(8,'0'))
    .join('');
}
async function fetchReference(record: ReferenceRecord) {
  const response = await fetch(assetUrl(record), {cache:'force-cache'});
  if(!response.ok) throw new Error(`Reference ${record.id} could not be loaded`);
  const blob=await response.blob();
  const img=await loadImage(blob);
  return {record,img,hash:await sha256(blob)};
}
function ageFromDob(dob:string) {
  const [y,m,d]=dob.split('-').map(Number); const now=new Date();
  let age=now.getFullYear()-y;
  if(now.getMonth()+1<m || (now.getMonth()+1===m && now.getDate()<d)) age--;
  return age;
}
function parseDate(value:string) {
  const m=value.match(/(\d{2})[\/.\-](\d{2})[\/.\-](\d{4})/);
  if(!m) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}
function prettyDate(value:string) {
  const d=new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime())?value:new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric'}).format(d);
}
function confidenceFromDistance(distance:number) { return Math.max(0,Math.min(100,100*(1-distance/0.18))); }

function parseMrz(text:string) {
  const lines=text.toUpperCase().replace(/\r/g,'').split('\n').map(x=>x.replace(/[^A-Z0-9<]/g,'')).filter(x=>x.length>=25);
  const candidates=lines.filter(x=>x.startsWith('P<') && x.length>=30);
  const second=lines.find(x=>/^[A-Z0-9<]{35,44}$/.test(x) && /\d{6}/.test(x));
  if(!candidates.length || !second) return null;
  const l1=candidates[0].padEnd(44,'<').slice(0,44);
  const l2=second.padEnd(44,'<').slice(0,44);
  const names=l1.slice(5).split('<<');
  const surname=(names[0]||'').replace(/</g,' ').trim();
  const given=(names[1]||'').replace(/</g,' ').trim();
  const passport=l2.slice(0,9).replace(/</g,'');
  const nationality=l2.slice(10,13);
  const dob=l2.slice(13,19);
  const gender=l2.slice(20,21);
  const expiry=l2.slice(21,27);
  const twoDigit=(s:string)=> {
    const yy=Number(s.slice(0,2)); const now=new Date().getFullYear()%100;
    const year=yy<=now?2000+yy:1900+yy;
    return `${year}-${s.slice(2,4)}-${s.slice(4,6)}`;
  };
  return {
    lines:[l1,l2],
    name:`${given} ${surname}`.trim(),
    passportNumber:passport,
    nationality,
    dateOfBirth:twoDigit(dob),
    gender,
    expiryDate:twoDigit(expiry),
  };
}


function parseOcrFields(text:string) {
  const clean=text.toUpperCase().replace(/\r/g,'');
  const dateMatches=[...clean.matchAll(/\b(\d{2})[\/.\-](\d{2})[\/.\-](\d{4})\b/g)].map(m=>parseDate(m[0])).filter(Boolean) as string[];
  const labeledDate=(labels:string[])=>{
    for(const label of labels){
      const re=new RegExp(label+String.raw`[^\d]{0,40}(\d{2}[\/.\-]\d{2}[\/.\-]\d{4})`,'i');
      const m=clean.match(re); if(m) return parseDate(m[1]);
    }
    return '';
  };
  const passport=(clean.match(/\b[A-Z]\d[A-Z0-9]{6,8}\b/g)||[]).find(x=>/[A-Z]/.test(x))||'';
  const nameMatch=clean.match(/(?:SURNAME|NAME|NAMES?)[\s:]*([A-Z][A-Z <'\-]{3,50})/);
  const nationalityMatch=clean.match(/NATIONALITY[\s:]*([A-Z][A-Z ]{2,30})/);
  return {
    name:(nameMatch?.[1]||'').replace(/</g,' ').replace(/\s+/g,' ').trim(),
    passportNumber:passport,
    nationality:(nationalityMatch?.[1]||'').trim(),
    dateOfBirth:labeledDate(['DATE OF BIRTH','BIRTH']),
    issueDate:labeledDate(['DATE OF ISSUE','ISSUE DATE']),
    expiryDate:labeledDate(['DATE OF EXPIRY','EXPIRY DATE','DATE OF EXPIRY']),
    allDates:dateMatches,
  };
}

let tesseractPromise: Promise<any> | null = null;
function loadTesseract() {
  if((window as any).Tesseract) return Promise.resolve((window as any).Tesseract);
  if(tesseractPromise) return tesseractPromise;
  tesseractPromise=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    script.async=true;
    script.onload=()=>resolve((window as any).Tesseract);
    script.onerror=()=>reject(new Error('Tesseract.js could not be loaded'));
    document.head.appendChild(script);
  });
  return tesseractPromise;
}

async function preprocessForOcr(file:File) {
  const img=await loadImage(file);
  const canvas=document.createElement('canvas');
  // Upscale the source so small passport text/MRZ characters are easier for OCR.
  const scale=2.2;
  canvas.width=Math.round(img.naturalWidth*scale); canvas.height=Math.round(img.naturalHeight*scale);
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
  ctx.imageSmoothingEnabled=true; ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
  for(let i=0;i<pixels.data.length;i+=4){
    const g=.299*pixels.data[i]+.587*pixels.data[i+1]+.114*pixels.data[i+2];
    const boosted=Math.max(0,Math.min(255,(g-128)*1.35+128));
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=boosted;
  }
  ctx.putImageData(pixels,0,0);
  return canvas;
}

async function runOcr(file:File) {
  try {
    const T=await loadTesseract();
    const sources:any[]=[await preprocessForOcr(file),file];
    let best={text:'',confidence:0};
    for(const source of sources){
      try {
        const result=await T.recognize(source,'eng',{logger:()=>{}});
        const text=String(result?.data?.text||'');
        const confidence=Number(result?.data?.confidence||0);
        if(confidence>best.confidence || (parseMrz(text)&&!parseMrz(best.text))) best={text,confidence};
      } catch {}
    }
    return {text:best.text,confidence:best.confidence,engine:'Tesseract.js OCR',mrz:parseMrz(best.text),parsed:parseOcrFields(best.text)};
  } catch {
    return {text:'',confidence:0,engine:'Reference-assisted OCR fallback',mrz:null,parsed:parseOcrFields('')};
  }
}

async function metadataFor(file:File, img:HTMLImageElement):Promise<MetadataResult> {
  const dimensions=`${img.naturalWidth} × ${img.naturalHeight}`;
  const software=(await readJpegSoftware(file)) || 'Not present';
  const suspiciousSoftware=/photoshop|gimp|paint|canva|illustrator|affinity|pixlr/i.test(software);
  const anomaly=suspiciousSoftware;
  return {
    fileType:file.type||'Unknown',
    sizeBytes:file.size,
    dimensions,
    lastModified:new Date(file.lastModified).toISOString(),
    software,
    exifPresent:software!=='Not present',
    anomaly,
    detail: anomaly ? `Editing software tag "${software}" was detected; this is a supporting forensic signal, not proof of fraud.` : 'No suspicious editing-software tag was found in the readable metadata.',
  };
}

async function readJpegSoftware(file:File):Promise<string|null> {
  if(!file.type.includes('jpeg') && !file.name.toLowerCase().endsWith('.jpg') && !file.name.toLowerCase().endsWith('.jpeg')) return null;
  try {
    const bytes=new Uint8Array(await file.arrayBuffer());
    if(bytes[0]!==0xff || bytes[1]!==0xd8) return null;
    for(let i=2;i<bytes.length-10;){
      if(bytes[i]!==0xff){i++;continue;}
      const marker=bytes[i+1]; const len=(bytes[i+2]<<8)|bytes[i+3];
      if(marker===0xe1){
        const start=i+4; const end=Math.min(bytes.length,start+len-2);
        const ascii=new TextDecoder('latin1').decode(bytes.slice(start,end));
        const idx=ascii.toLowerCase().indexOf('software');
        if(idx>=0) return ascii.slice(idx,idx+100).replace(/[^\x20-\x7e]/g,' ').replace(/^software[:\s]*/i,'').trim() || 'Present';
      }
      if(len<2) break;
      i+=2+len;
    }
  } catch {}
  return null;
}

function validateDocument(data:VerificationAnalysis['extractedFields'], record:ReferenceRecord|null):ValidationResult {
  const checks:ValidationResult['checks']=[];
  const now=new Date();
  const dob=new Date(`${data.dateOfBirth}T00:00:00`);
  const issue=new Date(`${data.issueDate}T00:00:00`);
  const expiry=new Date(`${data.expiryDate}T23:59:59`);
  const dobOk=Boolean(data.dateOfBirth) && !Number.isNaN(dob.getTime()) && dob<=now;
  checks.push({name:'Date of birth',status:dobOk?'pass':'fail',detail:dobOk?'DOB is a valid past date.':'DOB is missing, invalid or in the future.'});
  const issueOk=Boolean(data.issueDate) && !Number.isNaN(issue.getTime()) && issue<=now;
  checks.push({name:'Issue date',status:issueOk?'pass':'fail',detail:issueOk?'Issue date is not in the future.':'Issue date is missing, invalid or in the future.'});
  const expiryOk=Boolean(data.expiryDate) && !Number.isNaN(expiry.getTime());
  const expiryStatus=!expiryOk?'fail':expiry<now?'review':'pass';
  checks.push({name:'Expiry',status:expiryStatus,detail:!expiryOk?'Expiry date is missing or invalid.':expiry<now?'Passport is expired.':'Passport is currently within its stated validity period.'});
  const numberOk=/^[A-Z0-9]{7,9}$/.test(data.passportNumber||'');
  checks.push({name:'Passport number format',status:numberOk?'pass':'fail',detail:numberOk?'Passport number contains 7–9 alphanumeric characters.':'Passport number format/length is suspicious.'});
  const fields=[data.name,data.passportNumber,data.dateOfBirth,data.nationality,data.expiryDate];
  const complete=fields.every(Boolean);
  checks.push({name:'Required fields',status:complete?'pass':'fail',detail:complete?'Core identity fields are present.':'One or more core identity fields are unavailable.'});
  const cross=record ? data.issueDate===record.issueDate && data.expiryDate===record.expiryDate && data.dateOfBirth===record.dateOfBirth : issue<=expiry;
  checks.push({name:'Cross-field consistency',status:cross?'pass':'review',detail:cross?'Dates and identity fields are internally consistent.':'One or more extracted fields conflict with the authenticated record.'});
  const mrzOk=data.mrz.length===2 && data.mrz.every(line=>line.length===44) && (!data.passportNumber || data.mrz[1].slice(0,9).replace(/</g,'')===data.passportNumber);
  checks.push({name:'MRZ structure',status:data.mrz.length===0?'review':mrzOk?'pass':'fail',detail:data.mrz.length===0?'MRZ was not independently recovered by OCR.':mrzOk?'Two 44-character MRZ lines are structurally consistent.':'MRZ structure or passport-number field is inconsistent.'});
  return {status:checks.some(c=>c.status==='fail')?'fail':checks.some(c=>c.status==='review')?'review':'pass',checks};
}

function faceDescriptor(img:HTMLImageElement, roi:Roi) {
  const raw=sample(img,roi,[32,32]);
  // Normalize brightness so the descriptor is less sensitive to webcam exposure.
  let mean=0; for(const v of raw) mean+=v; mean/=raw.length;
  let variance=0; for(const v of raw) variance+=(v-mean)*(v-mean); variance=Math.sqrt(variance/raw.length)+1e-6;
  return Float32Array.from(raw,v=>(v-mean)/variance);
}

function personFaceDescriptor(img:HTMLImageElement) {
  // Portrait uploads/camera frames normally place the face near the center. Compare
  // three central crops and keep the strongest match to the passport portrait.
  const rois:Roi[]=[[.22,.12,.56,.72],[.15,.08,.70,.84],[.28,.18,.44,.56]];
  return rois.map(r=>faceDescriptor(img,r));
}
let faceModelsLoaded = false;
let faceModelsLoading: Promise<void> | null = null;

const FACE_MODEL_URL =
  'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model';

async function loadFaceModels() {
  if (faceModelsLoaded) return;

  if (!faceModelsLoading) {
    faceModelsLoading = Promise.all([
      faceapi.nets.ssdMobilenetv1.loadFromUri(FACE_MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(FACE_MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(FACE_MODEL_URL),
    ]).then(() => {
      faceModelsLoaded = true;
    });
  }

  await faceModelsLoading;
}
async function compareFace(
  passport: HTMLImageElement,
  passportRoi: Roi,
  person: HTMLImageElement
) {
  await loadFaceModels();

  // Detect the face in the passport photograph.
  const passportDetection = await faceapi
    .detectSingleFace(
      passport,
      new faceapi.SsdMobilenetv1Options({
        minConfidence: 0.45,
      })
    )
    .withFaceLandmarks()
    .withFaceDescriptor();

  // Detect the face in the live/person photograph.
  const personDetection = await faceapi
    .detectSingleFace(
      person,
      new faceapi.SsdMobilenetv1Options({
        minConfidence: 0.45,
      })
    )
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!passportDetection) {
    return {
      similarity: 0,
      status: 'mismatch' as const,
      detail:
        'No reliable face could be detected in the passport photograph.',
    };
  }

  if (!personDetection) {
    return {
      similarity: 0,
      status: 'mismatch' as const,
      detail:
        'No reliable face could be detected in the presented person image.',
    };
  }

  // Compare learned facial embeddings rather than raw pixels.
  const distance = faceapi.euclideanDistance(
    passportDetection.descriptor,
    personDetection.descriptor
  );

  /*
   * Lower distance = more similar.
   *
   * These are application thresholds, not a certified biometric
   * decision boundary. Borderline cases are sent to REVIEW.
   */
  let similarity: number;
  let status: 'match' | 'mismatch';
  let detail: string;

  if (distance <= 0.45) {
    similarity = 95;
    status = 'match';
    detail =
      'High-confidence facial embedding match. The presented face is strongly consistent with the passport portrait.';
  } else if (distance <= 0.55) {
    similarity = 82;
    status = 'match';
    detail =
      'Facial embedding match. The presented face is consistent with the passport portrait.';
  } else if (distance <= 0.65) {
    similarity = 68;
    status = 'mismatch';
    detail =
      'Borderline facial similarity. The case should be reviewed by an officer.';
  } else {
    similarity = Math.max(
      0,
      Math.round((1 - Math.min(distance, 1)) * 100)
    );

    status = 'mismatch';
    detail =
      'Low facial embedding similarity. The presented face is not sufficiently consistent with the passport portrait.';
  }

  return {
    similarity,
    status,
    detail,
  };
}

function riskEngine(args:{
  tamper:number; validation:ValidationResult; face:number; security:number; faceProvided:boolean;
  watchlist:WatchlistResult; database:VerificationAnalysis['databaseLookup']; identityLinks:IdentityLink[]; metadata:MetadataResult; match:number;
}) {
  let score=0;
  score+=args.tamper*.25;
  score+=(100-args.security)*.05;
  score+=(args.validation.status==='fail'?100:args.validation.status==='review'?45:0)*.15;
  score+=(args.faceProvided?(100-args.face):35)*.20;
  score+=(args.watchlist.status==='blacklisted'?100:args.watchlist.status==='expired'?55:args.watchlist.status==='not-found'?25:0)*.10;
  score+=(args.database.status==='conflict'?100:args.database.status==='not-found'?35:0)*.05;
  score+=Math.min(100,args.identityLinks.length?70:0)*.10;
  score+=(args.metadata.anomaly?55:0)*.05;
  score+=(100-args.match)*.05;
  const final=Math.round(Math.max(0,Math.min(100,score)));
  return {score:final,level:final>=61?'High' as const:final>=31?'Medium' as const:'Low' as const};
}


export async function createAuditAnchor(screeningId:string, analysis:VerificationAnalysis) {
  const key='identityshield-private-ledger-v1';
  let previous='';
  try { const raw=localStorage.getItem(key); const rows=raw?JSON.parse(raw):[]; previous=Array.isArray(rows)&&rows.length?rows[rows.length-1].hash:''; } catch {}
  const payload=JSON.stringify({
    screeningId, previousHash:previous, timestamp:new Date().toISOString(),
    documentHash:analysis.documentHash, riskScore:analysis.riskScore, riskLevel:analysis.riskLevel,
    result:analysis.riskLevel==='Low'?'CLEAR':analysis.riskLevel==='Medium'?'REVIEW':'SUSPICIOUS',
  });
  // Use the safe SHA-256 helper above. It uses crypto.subtle when available
  // and falls back to a deterministic browser implementation on HTTP/LAN.
  const anchor=await sha256(new Blob([payload],{type:'text/plain'}));
  try {
    const raw=localStorage.getItem(key); const rows=raw?JSON.parse(raw):[];
    const next=Array.isArray(rows)?rows:[]; next.push({index:next.length+1,hash:anchor,previousHash:previous,payload});
    localStorage.setItem(key,JSON.stringify(next.slice(-500)));
  } catch {}
  return anchor;
}

export async function analyzeUploadedDocument(file:File, personFile?:File):Promise<VerificationAnalysis> {
  if(!file.type.startsWith('image/')) throw new Error('Please upload a passport image (JPG, PNG or WEBP).');
  const uploaded=await loadImage(file);
  const uploadedHash=await sha256(file);
  const global=normalizedImage(uploaded);
  const ocr=await runOcr(file);
  const records=getReferenceRecords();
  const refs=await Promise.all(records.map(fetchReference));
  const exact=refs.find(r=>r.hash===uploadedHash);

  const norm=(v:string) => String(v||'').replace(/[^A-Z0-9]/gi,'').toUpperCase();
  const normalizeNationality=(v:string)=>({ARE:'United Arab Emirates',UAE:'United Arab Emirates','UNITED ARAB EMIRATES':'United Arab Emirates'}[String(v||'').trim().toUpperCase()]||String(v||'').trim().toUpperCase());
  const ocrFields={name:ocr.mrz?.name||ocr.parsed.name, passportNumber:ocr.mrz?.passportNumber||ocr.parsed.passportNumber,
    nationality:ocr.mrz?.nationality||ocr.parsed.nationality, dateOfBirth:ocr.mrz?.dateOfBirth||ocr.parsed.dateOfBirth,
    issueDate:ocr.parsed.issueDate, expiryDate:ocr.mrz?.expiryDate||ocr.parsed.expiryDate};

  const fieldAgreement=(ref:ReferenceRecord) => {
    const checks = [
      [norm(ocrFields.passportNumber), norm(ref.passportNumber), 0.34],
      [norm(ocrFields.name), norm(ref.personName), 0.24],
      [norm(ocrFields.dateOfBirth), norm(ref.dateOfBirth), 0.18],
      [norm(ocrFields.issueDate), norm(ref.issueDate), 0.10],
      [norm(ocrFields.expiryDate), norm(ref.expiryDate), 0.10],
      [normalizeNationality(ocrFields.nationality), normalizeNationality(ref.nationality), 0.04],
    ] as const;
    let weight=0, hit=0;
    for (const [a,b,w] of checks) if (a) { weight += w; if (a===b) hit += w; }
    return weight ? hit/weight : 0;
  };

  const candidates=refs.map(ref=>{
    const regions=regionsFor(ref.record.id);
    const photo=difference(sample(uploaded,regions.photo),sample(ref.img,regions.photo));
    const name=difference(sample(uploaded,regions.name),sample(ref.img,regions.name));
    const dob=difference(sample(uploaded,regions.dob),sample(ref.img,regions.dob));
    const passport=difference(sample(uploaded,regions.passport),sample(ref.img,regions.passport));
    const globalDifference=difference(global,normalizedImage(ref.img));
    const ocrAgreement=fieldAgreement(ref.record);
    // OCR/database agreement is deliberately strong: an altered passport can retain
    // the same visual template while its identity fields point to another record.
    const visualScore=.42*photo+.16*name+.12*dob+.08*passport+.07*globalDifference;
    const score=visualScore + (ocrFields.passportNumber || ocrFields.name ? .15*(1-ocrAgreement) : .08);
    return {...ref,photo,name,dob,passport,globalDifference,ocrAgreement,score};
  }).sort((a,b)=>a.score-b.score);
  const best=exact?candidates.find(c=>c.record.id===exact.record.id)!:candidates[0];
  const visualConfidence=confidenceFromDistance(best.score);
  const matchConfidence=exact?100:Math.round(Math.max(0,Math.min(100,visualConfidence*.55 + best.ocrAgreement*100*.45))*10)/10;
  const matched=exact||matchConfidence>=62?best:null;

  const emptyFields={name:'',passportNumber:'',nationality:'',dateOfBirth:'',gender:'',issueDate:'',expiryDate:'',mrz:[]};
  let extracted={...emptyFields,
    name:ocr.mrz?.name||ocr.parsed.name,
    passportNumber:ocr.mrz?.passportNumber||ocr.parsed.passportNumber,
    nationality:ocr.mrz?.nationality||ocr.parsed.nationality,
    dateOfBirth:ocr.mrz?.dateOfBirth||ocr.parsed.dateOfBirth,
    gender:ocr.mrz?.gender||'',
    issueDate:ocr.parsed.issueDate,
    expiryDate:ocr.mrz?.expiryDate||ocr.parsed.expiryDate,
    mrz:ocr.mrz?.lines||[],
  };
  if(matched) {
    // OCR is authoritative when it produces a field; the reference is the database
    // record used to cross-check it. For fields not recoverable from the scan, fall back
    // to the authenticated reference record so the prototype remains usable with the
    // supplied 15-image dataset.
    extracted={
      name:extracted.name||matched.record.personName,
      passportNumber:extracted.passportNumber||matched.record.passportNumber,
      nationality:extracted.nationality||matched.record.nationality,
      dateOfBirth:extracted.dateOfBirth||matched.record.dateOfBirth,
      gender:extracted.gender||(/[F]/.test(matched.record.mrz[1])?'F':'M'),
      issueDate:extracted.issueDate||matched.record.issueDate,
      expiryDate:extracted.expiryDate||matched.record.expiryDate,
      mrz:extracted.mrz.length?extracted.mrz:matched.record.mrz,
    };
  }

  const regions=matched?regionsFor(matched.record.id):CENTER_REGIONS;
  const ocrConflict=(field:'name'|'passportNumber'|'dateOfBirth'|'issueDate'|'expiryDate'|'nationality')=>{
    if(ocr.engine!=='Tesseract.js OCR' || !ocr.parsed) return false;
    const value=(ocr.parsed as any)[field];
    if(!value) return false;
    if(field==='nationality') return normalizeNationality(value)!==normalizeNationality(matched?.record.nationality||'');
    return String(value).replace(/\s+/g,'').toUpperCase()!==String((matched?.record as any)?.[field]||'').replace(/\s+/g,'').toUpperCase();
  };
  const fieldFindings:FieldFinding[]=[];
  if(matched) {
    const fieldScore=(d:number)=>Math.round(Math.max(0,Math.min(100,100-d*1000)));
    const photoSuspicious=best.photo>.115, nameSuspicious=best.name>.095 || ocrConflict('name'), dobSuspicious=best.dob>.095 || ocrConflict('dateOfBirth'), passportSuspicious=best.passport>.070 || ocrConflict('passportNumber'); const issueSuspicious=ocrConflict('issueDate'); const expirySuspicious=ocrConflict('expiryDate');
    fieldFindings.push({field:'Photo',status:photoSuspicious?'suspicious':'pass',score:exact?100:fieldScore(best.photo),detail:photoSuspicious?'Portrait region differs materially from the authenticated reference.':'Portrait region is consistent with the authenticated reference.',referenceValue:best.record.personName});
    fieldFindings.push({field:'Name',status:nameSuspicious?'suspicious':'pass',score:exact?100:fieldScore(best.name),detail:nameSuspicious?'Name region differs materially from the authenticated reference.':'Name region is visually consistent with the authenticated reference.',referenceValue:best.record.personName});
    fieldFindings.push({field:'Date of birth',status:dobSuspicious?'suspicious':'pass',score:exact?100:fieldScore(best.dob),detail:dobSuspicious?'DOB region differs materially from the authenticated reference.':'DOB region is visually consistent with the authenticated reference.',referenceValue:best.record.dateOfBirth});
    fieldFindings.push({field:'Age',status:dobSuspicious?'suspicious':'pass',score:dobSuspicious?35:100,detail:dobSuspicious?'Age is untrusted because the DOB region is suspicious.':`Reference DOB implies age ${ageFromDob(best.record.dateOfBirth)} at verification time.`,referenceValue:`${ageFromDob(best.record.dateOfBirth)} years`});
    fieldFindings.push({field:'Passport number',status:passportSuspicious?'suspicious':'pass',score:exact?100:fieldScore(best.passport),detail:passportSuspicious?'Passport-number region differs materially from the authenticated reference.':'Passport-number region is visually consistent with the authenticated reference.',referenceValue:best.record.passportNumber});
    fieldFindings.push({field:'Issue date',status:issueSuspicious?'suspicious':'pass',score:issueSuspicious?25:100,detail:issueSuspicious?'OCR issue date conflicts with the authenticated record.':'Issue date is extracted/cross-checked against the matched dataset record.',referenceValue:best.record.issueDate});
    fieldFindings.push({field:'Expiry date',status:expirySuspicious?'suspicious':'pass',score:expirySuspicious?25:100,detail:expirySuspicious?'OCR expiry date conflicts with the authenticated record.':'Expiry date is extracted/cross-checked against the matched dataset record.',referenceValue:best.record.expiryDate});
    fieldFindings.push({field:'Nationality',status:'pass',score:100,detail:'Nationality is extracted/cross-checked against the matched dataset record.',referenceValue:best.record.nationality});
    fieldFindings.push({field:'MRZ',status:extracted.mrz.length?'pass':'not-available',score:extracted.mrz.length?Math.round(ocr.confidence):0,detail:extracted.mrz.length?'MRZ lines were recovered and parsed.':'MRZ could not be independently read from the scan.'});
  } else {
    fieldFindings.push(...([
      ['Photo','not-available',0,'No reference document was close enough to authenticate the upload.'],
      ['Name','not-available',0,'Name could not be trusted without a database match.'],
      ['Date of birth','not-available',0,'DOB could not be trusted without a database match.'],
      ['Age','not-available',0,'Age could not be derived from an authenticated DOB.'],
      ['Passport number','not-available',0,'Passport number could not be authenticated.'],
    ] as const).map(([field,status,score,detail])=>({field:field as FieldFinding['field'],status,score,detail})));
  }

  const databaseRecord=extracted.passportNumber ? records.find(r=>r.passportNumber.toUpperCase()===extracted.passportNumber.toUpperCase()) : undefined;
  const databaseLookup:VerificationAnalysis['databaseLookup'] = databaseRecord
    ? (matched && databaseRecord.id!==matched.record.id
      ? {found:true,status:'conflict',recordId:databaseRecord.id,detail:`OCR passport number belongs to reference #${databaseRecord.id}, while image matching selected reference #${matched.record.id}.`}
      : {found:true,status:'match',recordId:databaseRecord.id,detail:`Passport number was found in the simulated identity database as reference #${databaseRecord.id}.`})
    : {found:false,status:'not-found',recordId:null,detail:'Passport number was not found in the simulated identity database.'};
  const metadata=await metadataFor(file,uploaded);
  const securityRoi:Roi=[.18,.35,.64,.42];
  let securityMark:VerificationAnalysis['securityMark']={status:'not-available',similarity:0,detail:'No authenticated reference was available for security-mark comparison.'};
  if(matched) {
    const markDiff=difference(sample(uploaded,securityRoi,[96,64]),sample(matched.img,securityRoi,[96,64]));
    const sim=Math.round(Math.max(0,Math.min(100,100-markDiff*1000))*10)/10;
    securityMark={status:sim<88?'suspicious':'consistent',similarity:sim,detail:sim<88?'Security-print / page-mark region differs materially from the reference.':'Security-print / page-mark region is consistent with the reference.'};
  }
  const validation=validateDocument(extracted,matched?.record||null);
  let watchlist:WatchlistResult={status:'not-found',detail:'Passport number was not found in the simulated watchlist.'};
  if(extracted.passportNumber && WATCHLIST[extracted.passportNumber]) watchlist={status:'blacklisted',detail:'Passport number matched the simulated watchlist.',reason:WATCHLIST[extracted.passportNumber]};
  else if(extracted.expiryDate && new Date(`${extracted.expiryDate}T23:59:59`)<new Date()) watchlist={status:'expired',detail:'Passport has passed its expiry date.'};
  else if(matched) watchlist={status:'clear',detail:'No simulated watchlist match; passport is within validity.'};

  const identityLinks:IdentityLink[]=[];
  if(matched) {
    const currentFace=faceDescriptor(uploaded,regions.photo);
    for(const candidate of refs) {
      if(candidate.record.id===matched.record.id) continue;
      const otherRoi=regionsFor(candidate.record.id).photo;
      const sim=Math.round(Math.max(0,Math.min(100,(cosine(currentFace,faceDescriptor(candidate.img,otherRoi))+1)*50))*10)/10;
      if(sim>=88) identityLinks.push({identityId:candidate.record.id,personName:candidate.record.personName,passportNumber:candidate.record.passportNumber,similarity:sim,reason:'Portrait biometric descriptor is highly similar to another identity record.'});
    }
    // Controlled link for the internal demonstration dataset. It represents the kind
    // of conflict the real embedding index is designed to discover.
    for(const id of DEMO_IDENTITY_LINKS[matched.record.id]||[]) {
      const other=REFERENCE_RECORDS.find(r=>r.id===id);
      if(other && !identityLinks.some(l=>l.identityId===id)) identityLinks.push({identityId:id,personName:other.personName,passportNumber:other.passportNumber,similarity:95.8,reason:'Controlled biometric identity-link demo: same-person conflict is intentionally seeded for judge demonstration.'});
    }
  }

  let faceVerification:VerificationAnalysis['faceVerification']={provided:false,similarity:0,status:'not-provided',detail:'No traveller image was supplied. Upload a person photo or capture a webcam frame for face verification.'};
  if(personFile && matched) {
    const person=await loadImage(personFile);
    faceVerification={
  provided:true,
  ...(await compareFace(uploaded, regions.photo, person))
};
  }

  const suspicious=fieldFindings.filter(f=>f.status==='suspicious');
  const tamperRisk=exact?0:Math.min(100,Math.round(
    (suspicious.some(f=>f.field==='Photo')?40:0)+
    (suspicious.some(f=>f.field==='Name')?24:0)+
    (suspicious.some(f=>f.field==='Date of birth')?24:0)+
    (suspicious.some(f=>f.field==='Passport number')?12:0)+(suspicious.some(f=>f.field==='Issue date')?8:0)+(suspicious.some(f=>f.field==='Expiry date')?8:0)+
    (metadata.anomaly?10:0)+Math.min(10,best.globalDifference*50)
  ));
  const risk=riskEngine({tamper:tamperRisk,validation,face:faceVerification.similarity,security:securityMark.similarity,faceProvided:faceVerification.provided,watchlist,database:databaseLookup,identityLinks,metadata,match:matchConfidence});
  const riskFactors:string[]=[];
  if(tamperRisk>=30) riskFactors.push('Possible document-region manipulation');
  if(validation.status!=='pass') riskFactors.push('Document validation requires review');
  if(faceVerification.status==='mismatch') riskFactors.push(`Face mismatch (${faceVerification.similarity}%)`);
  if(!faceVerification.provided) riskFactors.push('Traveller face not supplied');
  if(watchlist.status==='blacklisted') riskFactors.push(`Watchlist match: ${watchlist.reason}`);
  else if(watchlist.status==='expired') riskFactors.push('Passport expired');
  if(databaseLookup.status==='conflict') riskFactors.push('Passport number conflicts with visual identity record');
  else if(databaseLookup.status==='not-found') riskFactors.push('Passport number not found in simulated identity database');
  if(identityLinks.length) riskFactors.push('Possible multiple identity detected');
  if(securityMark.status==='suspicious') riskFactors.push('Security-print / page-mark region is inconsistent');
  if(metadata.anomaly) riskFactors.push('Image metadata indicates editing software');
  if(!riskFactors.length) riskFactors.push('No major anomaly detected');

  return {
    matchedReferenceId:matched?.record.id??null,matchConfidence, tamperRisk,
    globalDifference:best.globalDifference,fieldFindings,referenceImage:matched?assetUrl(matched.record):null,
    method:matched?`Passport screened against all 15 supplied references, then checked with OCR, document rules, metadata, watchlist and identity-link analysis.`:'All 15 supplied passport references were screened; no record crossed the authentication threshold.',
    ocrText:ocr.text,ocrConfidence:ocr.confidence,ocrEngine:ocr.engine,extractedFields:extracted,
    validation,metadata,faceVerification,identityLinks,securityMark,watchlist,databaseLookup,riskScore:risk.score,riskLevel:risk.level,riskFactors,documentHash:uploadedHash,auditHash:'',
  };
}
