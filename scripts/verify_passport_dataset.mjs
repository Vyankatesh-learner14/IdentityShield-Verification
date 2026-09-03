import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(process.cwd(), 'artifacts/identityshield/public/dataset');
const runtime = readdirSync(root).filter((name) => /^\d+\.jpg$/.test(name));
const source = readdirSync(join(root, 'source')).filter((name) => /\.(png|jpg|jpeg|webp)$/i.test(name));
const csv = readFileSync(join(root, 'source.csv'), 'utf8');
if (runtime.length !== 15) throw new Error(`Expected 15 runtime references, found ${runtime.length}`);
if (source.length !== 15) throw new Error(`Expected 15 original dataset files, found ${source.length}`);
if ((csv.match(/\n/g) ?? []).length < 15) throw new Error('Dataset CSV is incomplete');
for (const file of runtime) if (!existsSync(join(root, file))) throw new Error(`Missing ${file}`);
console.log(`PASS: ${runtime.length} runtime references + ${source.length} original supplied files + source.csv`);
