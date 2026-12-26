# KejaLens Backup Setup Guide

This document covers the environment variables, initial setup steps, and verification procedure for the Google Drive backup system.

---

## Required environment variables

Add these to your production secrets manager (never commit values to source control).

| Variable | Description | Format |
|---|---|---|
| `GOOGLE_SERVICE_ACCOUNT_KEY` | Full JSON key of the GCP service account that has the Drive API enabled with `drive.file` scope. | JSON blob (single-line or multi-line) |
| `BACKUP_ENCRYPTION_KEY` | 32-byte AES-256 key encoded as 64 hexadecimal characters. Used to encrypt database dumps and private documents before upload. | 64-char hex string |
| `BACKUP_DRIVE_FOLDER_ID` | The Google Drive folder ID of the `KejaLens_Backups/` root folder created under kejalens@gmail.com. | String (from Drive URL) |
| `DATABASE_URL` | PostgreSQL connection string — already required by the API. | `postgresql://user:pass@host:5432/db` |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` | Cloudflare R2 credentials — already required by the API. Used by media backup. | Strings |

### Generating `BACKUP_ENCRYPTION_KEY`

```bash
openssl rand -hex 32
```

This outputs a 64-character hex string. Store it in your secrets manager. **Never store it in Drive, in a backup archive, or in any file committed to source control.**

---

## Initial setup

### 1. Create a GCP service account

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a project.
3. Navigate to **IAM & Admin → Service Accounts → Create Service Account**.
4. Name it `kejalens-backup` (or similar). Grant no project-level roles.
5. After creation, open the service account and go to **Keys → Add Key → Create new key → JSON**. Download the JSON file — this is your `GOOGLE_SERVICE_ACCOUNT_KEY` value.
6. Enable the **Google Drive API** in the project (APIs & Services → Enable APIs → search "Drive API").

### 2. Create the KejaLens_Backups folder in Google Drive

1. Sign in to Google Drive as `kejalens@gmail.com`.
2. Create a folder named `KejaLens_Backups` (do not share it publicly).
3. Share the folder with the service account email (found in the JSON key under `client_email`), granting **Editor** access.
4. Copy the folder ID from the Drive URL: `https://drive.google.com/drive/folders/<FOLDER_ID>`. That `<FOLDER_ID>` is your `BACKUP_DRIVE_FOLDER_ID` value.

The backup service automatically creates the five subdirectories (`01_Database/`, `02_Property_Media/`, `03_Private_Verification/`, `04_System_Configuration/`, `05_Backup_Logs/`) on first use.

### 3. Seed BackupConfig rows

After running migrations, seed the four category configs via the API or directly in the database:

```sql
INSERT INTO "BackupConfig" (id, category, enabled, "cronExpression", "retentionDays", "updatedAt")
VALUES
  (gen_random_uuid(), 'DATABASE',     true, '0 2 * * *', 30, now()),
  (gen_random_uuid(), 'MEDIA',        true, '0 2 * * *', 30, now()),
  (gen_random_uuid(), 'PRIVATE_DOCS', true, '0 2 * * *', 90, now()),
  (gen_random_uuid(), 'CONFIG',       true, '0 2 * * *', 90, now())
ON CONFLICT (category) DO NOTHING;
```

Or use the Super Admin dashboard: **System Settings → Backup & Recovery → Schedule & Retention**.

### 4. Verify the connection

1. Set the three backup env vars in your environment.
2. Restart the API service.
3. In the Super Admin dashboard, click **Backup Config** → trigger a manual Config backup.
4. Confirm that a file appears in `KejaLens_Backups/04_System_Configuration/` in Google Drive.

---

## Notes on WAL archiving

Supabase-managed PostgreSQL does not expose WAL replication slots to application-level users. Point-in-time recovery finer than the daily `pg_dump` window requires Supabase's own PITR feature, available on paid Supabase plans and operated independently through the Supabase dashboard. The backup system records this limitation in each DATABASE run's `errorMessage` field for observability.
