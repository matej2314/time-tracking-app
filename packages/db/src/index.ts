import { PrismaClient } from "@prisma/client";

export { PrismaClient } from "@prisma/client";
export type {
  Employer,
  Project,
  Sheet,
  Task,
  Tracking,
  TrackingInterval,
  User,
} from "@prisma/client";

const globalForPrisma = globalThis as { prisma?: PrismaClient };

export function createPrismaClient(): PrismaClient {
  return (
    globalForPrisma.prisma ??
    new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    })
  );
}

export const prisma: PrismaClient = createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/** Fixed seed ids — stable for demo / smoke. */
export const SEED = {
  userId: "11111111-1111-4111-8111-111111111111",
  employerId: "22222222-2222-4222-8222-222222222222",
  projectId: "33333333-3333-4333-8333-333333333333",
  sheetId: "44444444-4444-4444-8444-444444444444",
  login: "demo",
  password: "demo1234",
} as const;
