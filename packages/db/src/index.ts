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
  /** Zwykły employer katalogowy („Nowy klient”). */
  employerId: "22222222-2222-4222-8222-222222222222",
  /** Preferowane id systemowego `self` (gdy jeszcze nie istnieje). */
  systemEmployerId: "55555555-5555-4555-8555-555555555555",
  projectId: "33333333-3333-4333-8333-333333333333",
  ownProjectId: "66666666-6666-4666-8666-666666666666",
  sheetId: "44444444-4444-4444-8444-444444444444",
  login: "demo",
  password: "demo1234",
} as const;
