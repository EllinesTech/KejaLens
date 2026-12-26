import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { getEnv } from '../config/env';

/**
 * AES-256-GCM secret encryption for payment provider credentials.
 *
 * Mirrors apps/api/src/storage/document-store.ts exactly: the 32-byte key comes
 * from DOCUMENT_ENCRYPTION_KEY (hex) and each blob carries its own 12-byte IV
 * plus a 16-byte GCM auth tag, stored as iv || tag || ciphertext (base64).
 *
 * Ciphertext lives only in PaymentProviderConfig.credentialsEncrypted. It is
 * decrypted in-server for provider calls and never included in any response.
 */
export function encryptSecret(plain: string): string {
  const env = getEnv();
  const keyBuf = Buffer.from(env.DOCUMENT_ENCRYPTION_KEY, 'hex');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyBuf, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64');
}

export function decryptSecret(blob: string): string {
  const env = getEnv();
  const keyBuf = Buffer.from(env.DOCUMENT_ENCRYPTION_KEY, 'hex');
  const data = Buffer.from(blob, 'base64');

  const iv = data.subarray(0, 12);
  const tag = data.subarray(12, 28);
  const encrypted = data.subarray(28);

  const decipher = createDecipheriv('aes-256-gcm', keyBuf, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
}
