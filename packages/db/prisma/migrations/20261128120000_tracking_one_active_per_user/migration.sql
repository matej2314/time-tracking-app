-- Partial unique: at most one active (stoppedAt IS NULL) tracking per user.
CREATE UNIQUE INDEX "Tracking_one_active_per_user" ON "Tracking" ("userId") WHERE "stoppedAt" IS NULL;
