// BackupConfig seed idempotency: exercises the exact CLI seeding function
// (database/seeds/backup-config.seed.cjs) against a mocked Prisma client so
// bootstrap can rely on the create-if-absent / already-present branches.
type BackupConfigRow = {
  category: string;
  cronExpression: string;
  retentionDays: number;
  enabled: boolean;
};

type SeedModule = {
  BACKUP_CONFIGS: Array<{ category: string; cronExpression: string; retentionDays: number }>;
  seedBackupConfigs: (
    prisma: unknown,
    log?: (message: string) => void,
  ) => Promise<string[]>;
};

// Plain require keeps the CommonJS seed module outside ts-jest transformation.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const seedModule = require('../../../../database/seeds/backup-config.seed.cjs') as SeedModule;

function makePrismaMock(existingCategories: string[]) {
  const rows = new Map<string, BackupConfigRow>(
    existingCategories.map((category) => [
      category,
      {
        category,
        cronExpression: 'operator-tuned',
        retentionDays: 1,
        enabled: true,
      },
    ]),
  );
  return {
    backupConfig: {
      findUnique: jest.fn(async ({ where }: { where: { category: string } }) =>
        rows.get(where.category) ?? null,
      ),
      create: jest.fn(async ({ data }: { data: BackupConfigRow }) => {
        rows.set(data.category, data);
        return data;
      }),
    },
    _rows: rows,
  };
}

describe('backup-config seed', () => {
  const silent = () => undefined;

  it('seeds exactly the four BackupConfig rows with the required policy values', async () => {
    const prisma = makePrismaMock([]);

    const created = await seedModule.seedBackupConfigs(prisma, silent);

    expect(created).toEqual(['DATABASE', 'MEDIA', 'PRIVATE_DOCS', 'CONFIG']);
    expect(prisma.backupConfig.create).toHaveBeenCalledTimes(4);
    for (const config of seedModule.BACKUP_CONFIGS) {
      expect(prisma.backupConfig.create).toHaveBeenCalledWith({
        data: {
          category: config.category,
          cronExpression: config.cronExpression,
          retentionDays: config.retentionDays,
          enabled: true,
        },
      });
    }
    expect(seedModule.BACKUP_CONFIGS).toEqual([
      { category: 'DATABASE', cronExpression: '0 2 * * *', retentionDays: 30 },
      { category: 'MEDIA', cronExpression: '0 2 * * *', retentionDays: 30 },
      { category: 'PRIVATE_DOCS', cronExpression: '0 2 * * *', retentionDays: 90 },
      { category: 'CONFIG', cronExpression: '0 2 * * *', retentionDays: 90 },
    ]);
  });

  it('is idempotent: a second run performs no creates and leaves tuned rows untouched', async () => {
    const prisma = makePrismaMock(['MEDIA']);

    const firstRun = await seedModule.seedBackupConfigs(prisma, silent);
    const secondRun = await seedModule.seedBackupConfigs(prisma, silent);

    expect(firstRun).toEqual(['DATABASE', 'PRIVATE_DOCS', 'CONFIG']);
    expect(secondRun).toEqual([]);
    // 1 pre-existing row + 3 seeded on the first run — nothing more.
    expect(prisma.backupConfig.create).toHaveBeenCalledTimes(3);
    // The operator-tuned MEDIA row was never overwritten.
    expect(prisma._rows.get('MEDIA')).toMatchObject({
      cronExpression: 'operator-tuned',
      retentionDays: 1,
    });
  });
});
