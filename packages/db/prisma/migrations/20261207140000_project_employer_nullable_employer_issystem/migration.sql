-- AlterTable
ALTER TABLE "Employer" ADD COLUMN "isSystem" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Project" ALTER COLUMN "employerId" DROP NOT NULL;

-- Partial unique: at most one system Employer per user
CREATE UNIQUE INDEX "Employer_one_system_self_per_user"
ON "Employer" ("userId")
WHERE "isSystem" = true;
