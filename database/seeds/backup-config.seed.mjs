// BackupConfig seed — idempotent backup policy defaults.
// Plain Node ESM on purpose, matching database/seed.mjs: no TypeScript, no
// build step, no imports of API workspace code. Upserts key on the unique
// BackupConfig.category column, so re-running never duplicates rows and never
// overwrites an operator-tuned existing configuration (empty update block).
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Four backup categories, each with its nightly 02:00 UTC cron and retention.
const BACKUP_CONFIGS = [
  { category: 'DATABASE', cronExpression: '0 2 * * *', retentionDays: 30 },
  { category: 'MEDIA', cronExpression: '0 2 * * *', retentionDays: 30 },
  { category: 'PRIVATE_DOCS', cronExpression: '0 2 * * *', retentionDays: 90 },
  { category: 'CONFIG', cronExpression: '0 2 * * *', retentionDays: 90 },
];

async function main() {
  for (const config of BACKUP_CONFIGS) {
    const existing = await prisma.backupConfig.findUnique({
      where: { category: config.category },
    });
    if (existing) {
      console.log(`BackupConfig ${config.category} already present — left untouched`);
      continue;
    }
    await prisma.backupConfig.create({
      data: { ...config, enabled: true },
    });
    console.log(`seeded BackupConfig ${config.category}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
