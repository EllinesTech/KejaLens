// BackupConfig seed — idempotent backup policy defaults.
// Plain Node CommonJS on purpose, matching database/seed.mjs conventions: no
// TypeScript, no build step, no imports of API workspace code. The .cjs
// extension keeps the CLI requireable so the API Jest suite can exercise the
// exact seeding function (idempotency spec lives at
// apps/api/src/backup/backup-config.seed.spec.ts).
//
// Seeding keys on the unique BackupConfig.category column: an already-present
// category is left untouched (create-if-absent), so re-running never
// duplicates rows and never overwrites an operator-tuned configuration.
const { PrismaClient } = require('@prisma/client');

// Four backup categories, each with its nightly 02:00 UTC cron and retention.
const BACKUP_CONFIGS = [
  { category: 'DATABASE', cronExpression: '0 2 * * *', retentionDays: 30 },
  { category: 'MEDIA', cronExpression: '0 2 * * *', retentionDays: 30 },
  { category: 'PRIVATE_DOCS', cronExpression: '0 2 * * *', retentionDays: 90 },
  { category: 'CONFIG', cronExpression: '0 2 * * *', retentionDays: 90 },
];

/**
 * Seed the four BackupConfig policy rows through the given Prisma client.
 * Returns the list of categories that were created by this run (empty when
 * every row already existed), so callers and tests can assert idempotency.
 */
async function seedBackupConfigs(prisma, log = console.log) {
  const created = [];
  for (const config of BACKUP_CONFIGS) {
    const existing = await prisma.backupConfig.findUnique({
      where: { category: config.category },
    });
    if (existing) {
      log(`BackupConfig ${config.category} already present — left untouched`);
      continue;
    }
    await prisma.backupConfig.create({
      data: { ...config, enabled: true },
    });
    created.push(config.category);
    log(`seeded BackupConfig ${config.category}`);
  }
  return created;
}

module.exports = { BACKUP_CONFIGS, seedBackupConfigs };

if (require.main === module) {
  const prisma = new PrismaClient();
  seedBackupConfigs(prisma)
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
