import crypto from 'node:crypto';
import { mkdir, readFile, rename, unlink } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';

export interface StoredFile { storageProvider: string; storageKey: string; fileHash: string; }
export interface StorageProvider {
  save(filePath: string, originalFilename: string, namespace: string): Promise<StoredFile>;
  remove(storageKey: string): Promise<void>;
}

export class LocalStorageProvider implements StorageProvider {
  async save(filePath: string, originalFilename: string, namespace: string): Promise<StoredFile> {
    const bytes = await readFile(filePath);
    const fileHash = crypto.createHash('sha256').update(bytes).digest('hex');
    const safeName = path.basename(originalFilename).replace(/[^a-zA-Z0-9._-]/g, '_').slice(-180) || 'upload';
    const storageKey = `${namespace}/${crypto.randomUUID()}-${safeName}`;
    const destination = path.join(env.UPLOAD_DIR, storageKey);
    await mkdir(path.dirname(destination), { recursive: true });
    await rename(filePath, destination);
    return { storageProvider: 'local', storageKey, fileHash };
  }

  async remove(storageKey: string): Promise<void> {
    const root = path.resolve(env.UPLOAD_DIR);
    const target = path.resolve(root, storageKey);
    if (!target.startsWith(`${root}${path.sep}`)) throw new Error('Invalid storage key');
    await unlink(target).catch((error: NodeJS.ErrnoException) => { if (error.code !== 'ENOENT') throw error; });
  }
}

export const storageProvider: StorageProvider = new LocalStorageProvider();
