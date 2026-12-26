-- CreateEnum
CREATE TYPE "BackupCategory" AS ENUM ('DATABASE', 'MEDIA', 'PRIVATE_DOCS', 'CONFIG');

-- CreateEnum
CREATE TYPE "BackupStatus" AS ENUM ('RUNNING', 'SUCCESS', 'FAILED');

-- CreateEnum
CREATE TYPE "BackupTrigger" AS ENUM ('SCHEDULER', 'ADMIN');

-- CreateTable
CREATE TABLE "BackupConfig" (
    "id" TEXT NOT NULL,
    "category" "BackupCategory" NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "cronExpression" TEXT NOT NULL DEFAULT '0 2 * * *',
    "retentionDays" INTEGER NOT NULL DEFAULT 30,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BackupConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BackupRun" (
    "id" TEXT NOT NULL,
    "category" "BackupCategory" NOT NULL,
    "status" "BackupStatus" NOT NULL DEFAULT 'RUNNING',
    "triggeredBy" "BackupTrigger" NOT NULL,
    "triggeredByUserId" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "sizeBytes" BIGINT,
    "fileCount" INTEGER,
    "checksumSha256" TEXT,
    "driveFileId" TEXT,
    "driveManifestId" TEXT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BackupRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BackupFileRecord" (
    "id" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "checksumSha256" TEXT NOT NULL,
    "lastBackedUpAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "driveFileId" TEXT NOT NULL,

    CONSTRAINT "BackupFileRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BackupManifest" (
    "id" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "manifestJson" TEXT NOT NULL,
    "driveFileId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BackupManifest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BackupNotificationSettings" (
    "id" TEXT NOT NULL,
    "emailEnabled" BOOLEAN NOT NULL DEFAULT false,
    "emailAddress" TEXT NOT NULL DEFAULT '',
    "notifyOnFailure" BOOLEAN NOT NULL DEFAULT true,
    "notifyOnSuccess" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BackupNotificationSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RestoreConfirmation" (
    "id" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RestoreConfirmation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BackupConfig_category_key" ON "BackupConfig"("category");

-- CreateIndex
CREATE UNIQUE INDEX "BackupFileRecord_storageKey_key" ON "BackupFileRecord"("storageKey");

-- CreateIndex
CREATE INDEX "BackupFileRecord_storageKey_idx" ON "BackupFileRecord"("storageKey");

-- CreateIndex
CREATE UNIQUE INDEX "BackupManifest_runId_key" ON "BackupManifest"("runId");

-- CreateIndex
CREATE INDEX "BackupRun_category_status_idx" ON "BackupRun"("category", "status");

-- CreateIndex
CREATE INDEX "BackupRun_startedAt_idx" ON "BackupRun"("startedAt");

-- CreateIndex
CREATE INDEX "RestoreConfirmation_runId_adminId_idx" ON "RestoreConfirmation"("runId", "adminId");

-- AddForeignKey
ALTER TABLE "BackupManifest" ADD CONSTRAINT "BackupManifest_runId_fkey" FOREIGN KEY ("runId") REFERENCES "BackupRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;
