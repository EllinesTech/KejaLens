import * as fs from 'fs';
import * as path from 'path';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { getEnv } from '../config/env';

const STORAGE_BASE = process.env.DOCUMENT_STORAGE_PATH ?? '/var/kejalens/documents';

export async function writeDocument(buf: Buffer, key: string): Promise<void> {
  const env = getEnv();
  const keyBuf = Buffer.from(env.DOCUMENT_ENCRYPTION_KEY, 'hex');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyBuf, iv);
  const encrypted = Buffer.concat([cipher.update(buf), cipher.final()]);
  const tag = cipher.getAuthTag();
  const output = Buffer.concat([iv, tag, encrypted]);

  const filePath = path.join(STORAGE_BASE, key);
  await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
  await fs.promises.writeFile(filePath, output);
}

export async function readDocument(key: string): Promise<Buffer> {
  const env = getEnv();
  const keyBuf = Buffer.from(env.DOCUMENT_ENCRYPTION_KEY, 'hex');
  const filePath = path.join(STORAGE_BASE, key);
  const data = await fs.promises.readFile(filePath);

  const iv = data.subarray(0, 12);
  const tag = data.subarray(12, 28);
  const encrypted = data.subarray(28);

  const decipher = createDecipheriv('aes-256-gcm', keyBuf, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}
