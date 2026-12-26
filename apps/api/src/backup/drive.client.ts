import { Injectable, Logger } from '@nestjs/common';
import { google } from 'googleapis';
import { Readable } from 'stream';
import { env } from '../config/env';

export interface FolderIds {
  database: string;
  media: string;
  privateDocs: string;
  config: string;
  logs: string;
}

@Injectable()
export class DriveClient {
  private readonly logger = new Logger(DriveClient.name);
  private readonly SCOPES = ['https://www.googleapis.com/auth/drive.file'];

  private getDrive() {
    const keyJson = env.GOOGLE_SERVICE_ACCOUNT_KEY;
    if (!keyJson) {
      throw new Error('GOOGLE_SERVICE_ACCOUNT_KEY is not configured');
    }
    let credentials: object;
    try {
      credentials = JSON.parse(keyJson) as object;
    } catch {
      throw new Error('GOOGLE_SERVICE_ACCOUNT_KEY is not valid JSON');
    }
    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: this.SCOPES,
    });
    return google.drive({ version: 'v3', auth });
  }

  /** Find an existing folder by name under parentId, or create it. Returns folder ID. */
  async getOrCreateFolder(name: string, parentId?: string): Promise<string> {
    return this.withRetry(async () => {
      const drive = this.getDrive();
      const q =
        `mimeType='application/vnd.google-apps.folder' and name='${name}' and trashed=false` +
        (parentId ? ` and '${parentId}' in parents` : '');
      const list = await drive.files.list({ q, fields: 'files(id,name)', pageSize: 1 });
      const existing = list.data.files?.[0];
      if (existing?.id) return existing.id;

      const created = await drive.files.create({
        requestBody: {
          name,
          mimeType: 'application/vnd.google-apps.folder',
          parents: parentId ? [parentId] : undefined,
        },
        fields: 'id',
      });
      if (!created.data.id) throw new Error(`Failed to create Drive folder: ${name}`);
      return created.data.id;
    });
  }

  /** Create the full KejaLens_Backups subdirectory structure under rootId. */
  async ensureDirectoryStructure(rootId: string): Promise<FolderIds> {
    const [database, media, privateDocs, config, logs] = await Promise.all([
      this.getOrCreateFolder('01_Database', rootId),
      this.getOrCreateFolder('02_Property_Media', rootId),
      this.getOrCreateFolder('03_Private_Verification', rootId),
      this.getOrCreateFolder('04_System_Configuration', rootId),
      this.getOrCreateFolder('05_Backup_Logs', rootId),
    ]);
    return { database, media, privateDocs, config, logs };
  }

  /** Upload a file buffer to Drive. Returns the new Drive file ID. */
  async uploadFile(opts: {
    name: string;
    content: Buffer;
    mimeType: string;
    parentId: string;
  }): Promise<string> {
    return this.withRetry(async () => {
      const drive = this.getDrive();
      const stream = Readable.from(opts.content);
      const res = await drive.files.create({
        requestBody: {
          name: opts.name,
          parents: [opts.parentId],
        },
        media: { mimeType: opts.mimeType, body: stream },
        fields: 'id',
      });
      if (!res.data.id) throw new Error(`Drive upload returned no file ID for: ${opts.name}`);
      return res.data.id;
    });
  }

  /** Search for a file by name in a parent folder. Returns file ID or null. */
  async fileExists(name: string, parentId: string): Promise<string | null> {
    return this.withRetry(async () => {
      const drive = this.getDrive();
      const q = `name='${name}' and '${parentId}' in parents and trashed=false`;
      const res = await drive.files.list({ q, fields: 'files(id,name)', pageSize: 1 });
      return res.data.files?.[0]?.id ?? null;
    });
  }

  /** Delete a file by its Drive file ID. */
  async deleteFile(fileId: string): Promise<void> {
    return this.withRetry(async () => {
      const drive = this.getDrive();
      await drive.files.delete({ fileId });
    });
  }

  /** Check whether the service account can access the file. Returns true if accessible. */
  async verifyOwnership(fileId: string): Promise<boolean> {
    try {
      return await this.withRetry(async () => {
        const drive = this.getDrive();
        const res = await drive.files.get({
          fileId,
          fields: 'id,capabilities',
        });
        return !!res.data.id;
      });
    } catch {
      return false;
    }
  }

  /** Download a file by its Drive file ID and return as a Buffer. */
  async downloadFile(fileId: string): Promise<Buffer> {
    return this.withRetry(async () => {
      const drive = this.getDrive();
      const res = await drive.files.get(
        { fileId, alt: 'media' },
        { responseType: 'arraybuffer' },
      );
      return Buffer.from(res.data as ArrayBuffer);
    });
  }

  private async withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
    let lastError: unknown;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await fn();
      } catch (err: unknown) {
        const status = (err as { code?: number; status?: number })?.code ?? (err as { status?: number })?.status;
        // Don't retry on 4xx client errors (except 429 rate-limit)
        if (status && status >= 400 && status < 500 && status !== 429) {
          throw err;
        }
        lastError = err;
        if (attempt < maxAttempts - 1) {
          const delay = Math.pow(2, attempt) * 1000;
          this.logger.warn(`Drive API attempt ${attempt + 1} failed; retrying in ${delay}ms`);
          await new Promise((r) => setTimeout(r, delay));
        }
      }
    }
    throw lastError;
  }
}
