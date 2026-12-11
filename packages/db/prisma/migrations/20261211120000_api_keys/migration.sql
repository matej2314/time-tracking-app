CREATE TABLE "ApiKeys" (
    "id" UUID NOT NULL,
    "keyName" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ApiKeys_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ApiKeys_keyName_key" ON "ApiKeys"("keyName");
CREATE INDEX "ApiKeys_userId_idx" ON "ApiKeys"("userId");

ALTER TABLE "ApiKeys" ADD CONSTRAINT "ApiKeys_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
