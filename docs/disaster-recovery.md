# KejaLens Disaster Recovery Procedure

---

## Recovery objectives

| Metric | Target |
|---|---|
| Recovery Point Objective (RPO) | 24 hours (daily full `pg_dump`) |
| Recovery Time Objective (RTO) | 4 hours from decision to restored staging |

For RPO < 24 hours: use Supabase's own Point-in-Time Recovery feature (Supabase Pro plan), operated through the Supabase dashboard independently of this backup system.

---

## Supabase WAL limitation

Supabase-managed PostgreSQL does not expose WAL replication slots or `pg_receivewal` access to application users. The backup system therefore uses daily `pg_dump` as the sole automated database backup mechanism. Each `BackupRun` row for category `DATABASE` records this limitation in the `errorMessage` field.

**Mitigation**: Daily `pg_dump` covers the 24-hour RPO. For stricter RPO, enable Supabase PITR from the Supabase dashboard.

---

## Full database recovery procedure

### Prerequisites

- Access to the Super Admin dashboard with `SUPER_ADMIN` role.
- SSH access to the staging server.
- A second `SUPER_ADMIN` user available for production restore approval.
- `BACKUP_ENCRYPTION_KEY` available to the API service (must already be in environment — do not handle it in the dashboard).

### Step 1 — Log in and navigate

Log in to the Super Admin dashboard. Go to **System Settings → Backup & Recovery**.

### Step 2 — Select the target backup

In the **Database Backup History** table, identify the backup run to restore from (by timestamp and size). Note its run ID.

In the **Restoration** panel, select this run from the dropdown.

### Step 3 — Request a restore token

Click **Request Restore Token**. Copy the token from the read-only field. The token expires in 15 minutes.

### Step 4 — Confirm restore to staging

Click **Confirm Restore to Staging**. The API will:

1. Verify your confirmation token.
2. Download the encrypted dump from Google Drive.
3. Decrypt it using `BACKUP_ENCRYPTION_KEY`.
4. Write it to a temporary file on the API server.
5. Return `nextSteps` instructions.

Read the `nextSteps` message in the UI.

### Step 5 — Restore to staging database

SSH to the staging server and run the command shown in `nextSteps`:

```bash
psql $STAGING_DATABASE_URL < /tmp/kejalens_restore_<runId>.sql
```

Replace `<runId>` with the actual run ID shown in the instructions.

### Step 6 — Verify staging

After the restore completes, run sanity checks:

```bash
psql $STAGING_DATABASE_URL -c "SELECT COUNT(*) FROM \"User\";"
psql $STAGING_DATABASE_URL -c "SELECT COUNT(*) FROM \"Listing\" WHERE status = 'PUBLISHED';"
psql $STAGING_DATABASE_URL -c "SELECT COUNT(*) FROM \"Payment\" WHERE status = 'CONFIRMED';"
psql $STAGING_DATABASE_URL -c "SELECT COUNT(*) FROM \"Subscription\" WHERE status = 'ACTIVE';"
```

Compare counts to expected values. Check that payment and subscription records are consistent with user records.

### Step 7 — Approve production restore (requires two SUPER_ADMINs)

If staging verification passes:

1. The first `SUPER_ADMIN` enters the second admin's user ID and that admin's confirmation token (generated the same way — the second admin requests their own token from the same backup run).
2. Click **Approve Production Restore**. This records the dual-admin approval in the audit log.

This step does **not** execute the production restore automatically. It records intent and readiness.

### Step 8 — Execute production restore (DBA/operator step)

A DBA or operator with production database credentials:

1. Takes a snapshot of the current production database first:
   ```bash
   pg_dump $DATABASE_URL -f /tmp/kejalens_pre_restore_snapshot.sql
   ```
2. Runs the restore:
   ```bash
   psql $DATABASE_URL < /tmp/kejalens_restore_<runId>.sql
   ```
3. Verifies the same row counts as step 6, now against production.

### Step 9 — Post-restore verification

- Check that the application serves requests normally.
- Verify that payment webhooks are still wired correctly.
- Confirm that no active subscriptions are missing.
- Notify the engineering team.

---

## File backup recovery procedure

To recover property media or private documents from Google Drive:

1. Locate the file in Google Drive under `KejaLens_Backups/02_Property_Media/` or `KejaLens_Backups/03_Private_Verification/`.
2. Download the file.
3. For public media (no `.enc` extension): upload directly to the R2 bucket using the Cloudflare dashboard or `aws s3 cp`.
4. For private documents (`.enc` extension): decrypt with the `BACKUP_ENCRYPTION_KEY`:
   ```bash
   # Using Node.js:
   node -e "
   const fs = require('fs');
   const { createDecipheriv } = require('crypto');
   const key = Buffer.from(process.env.BACKUP_ENCRYPTION_KEY, 'hex');
   const data = fs.readFileSync('file.enc');
   const iv = data.subarray(0, 12);
   const tag = data.subarray(12, 28);
   const enc = data.subarray(28);
   const d = createDecipheriv('aes-256-gcm', key, iv);
   d.setAuthTag(tag);
   fs.writeFileSync('file.dec', Buffer.concat([d.update(enc), d.final()]));
   "
   ```
5. Store the decrypted file back in the document storage path (`/var/kejalens/documents/`) or re-encrypt with `DOCUMENT_ENCRYPTION_KEY` for local storage.

---

## Monthly recovery testing

Each month:

1. Trigger a manual DATABASE backup from the dashboard.
2. Follow steps 1–6 above to restore to the staging environment.
3. Verify row counts match production values from before the test.
4. Document the result (timestamp, counts, outcome) in the team's operations log.
5. If restoration fails, escalate immediately — do not leave a broken recovery path unresolved.

---

## Escalation contacts

| Role | Contact |
|---|---|
| DBA / Infrastructure lead | _Fill in before production_ |
| Super Admin #1 | _Fill in before production_ |
| Super Admin #2 | _Fill in before production_ |
| Supabase support | https://supabase.com/support |
| Cloudflare support | https://support.cloudflare.com |

---

## Related documents

- [backup-setup.md](./backup-setup.md) — environment variables and initial setup
- [ARCHITECTURE.md](./ARCHITECTURE.md) — overall system architecture
- [OPERATIONS.md](./OPERATIONS.md) — operational runbook
