-- AlterTable
ALTER TABLE "Sheet" ADD COLUMN "projectName" TEXT;

-- Backfill from live project relation (active sheets).
UPDATE "Sheet" AS s
SET "projectName" = p.name
FROM "Project" AS p
WHERE s."projectId" = p.id
  AND s."projectName" IS NULL;
