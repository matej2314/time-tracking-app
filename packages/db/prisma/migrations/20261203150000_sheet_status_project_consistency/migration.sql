-- Normalize rows that violate the invariant (e.g. SetNull without archive).
UPDATE "Sheet"
SET "status" = 'archived'
WHERE "status" = 'active'
  AND "projectId" IS NULL;
UPDATE "Sheet"
SET "projectId" = NULL
WHERE "status" = 'archived'
  AND "projectId" IS NOT NULL;
-- active ⇔ projectId set; archived ⇔ orphan (not expressible in Prisma DSL).
ALTER TABLE "Sheet"
ADD CONSTRAINT "Sheet_status_project_consistency" CHECK (
    (
      "status" = 'active'
      AND "projectId" IS NOT NULL
    )
    OR (
      "status" = 'archived'
      AND "projectId" IS NULL
    )
  );