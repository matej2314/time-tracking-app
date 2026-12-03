-- CreateEnum
CREATE TYPE "SheetStatus" AS ENUM ('active', 'archived');
-- AlterTable
ALTER TABLE "Sheet"
ADD COLUMN "status" "SheetStatus",
  ADD COLUMN "userId" UUID;
UPDATE "Sheet" AS s
SET "status" = 'active',
  "userId" = p."userId"
FROM "Project" p
WHERE s."projectId" = p."id";
ALTER TABLE "Sheet"
ALTER COLUMN "status"
SET NOT NULL,
  ALTER COLUMN "status"
SET DEFAULT 'active',
  ALTER COLUMN "userId"
SET NOT NULL;
ALTER TABLE "Sheet"
ALTER COLUMN "projectId" DROP NOT NULL;
ALTER TABLE "Sheet" DROP CONSTRAINT "Sheet_projectId_fkey";
ALTER TABLE "Sheet"
ADD CONSTRAINT "Sheet_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Sheet"
ADD CONSTRAINT "Sheet_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE
SET NULL ON UPDATE CASCADE;
CREATE INDEX "Sheet_userId_idx" ON "Sheet"("userId");
CREATE INDEX "Sheet_status_idx" ON "Sheet"("status");