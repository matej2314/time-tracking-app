-- CreateEnum
CREATE TYPE "IntervalType" AS ENUM ('work', 'pause');

-- AlterTable
ALTER TABLE "TrackingInterval" ADD COLUMN "type" "IntervalType";

-- Backfill: dotychczasowe wiersze = segmenty pracy
UPDATE "TrackingInterval" SET "type" = 'work' WHERE "type" IS NULL;

ALTER TABLE "TrackingInterval" ALTER COLUMN "type" SET NOT NULL;
