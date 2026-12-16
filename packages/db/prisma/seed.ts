import { PasswordHasher } from "@nestjs/authentication";
import { PrismaClient } from "@prisma/client";
import { SEED } from "../src/index";

/** Zgodne z `SYSTEM_SELF_EMPLOYER_NAME` w shared (seed bez dep na shared). */
const SYSTEM_SELF_EMPLOYER_NAME = "self";

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  const hasher = new PasswordHasher({ logN: 14 });
  const passwordHash = await hasher.hash(SEED.password);

  try {
    await prisma.user.upsert({
      where: { id: SEED.userId },
      create: {
        id: SEED.userId,
        login: SEED.login,
        passwordHash,
      },
      update: {
        login: SEED.login,
        passwordHash,
      },
    });

    // Katalogowy employer (nie systemowy) — jak zwykły CRUD.
    await prisma.employer.upsert({
      where: { id: SEED.employerId },
      create: {
        id: SEED.employerId,
        name: "Nowy klient",
        isSystem: false,
        userId: SEED.userId,
      },
      update: { name: "Nowy klient", isSystem: false },
    });

    // Systemowy `self` jak ensureSystemSelf (lazy na prod) — tylko FK pod projekt własny.
    const existingSystem = await prisma.employer.findFirst({
      where: { userId: SEED.userId, isSystem: true },
    });
    const systemEmployerId = existingSystem?.id ?? SEED.systemEmployerId;
    if (existingSystem) {
      await prisma.employer.update({
        where: { id: existingSystem.id },
        data: { name: SYSTEM_SELF_EMPLOYER_NAME, isSystem: true },
      });
    } else {
      await prisma.employer.create({
        data: {
          id: SEED.systemEmployerId,
          name: SYSTEM_SELF_EMPLOYER_NAME,
          isSystem: true,
          userId: SEED.userId,
        },
      });
    }

    await prisma.project.upsert({
      where: { id: SEED.projectId },
      create: {
        id: SEED.projectId,
        name: "PoC Demo",
        stack: "TypeScript / Nest / Next",
        githubUrl: null,
        userId: SEED.userId,
        employerId: SEED.employerId,
      },
      update: {
        name: "PoC Demo",
        stack: "TypeScript / Nest / Next",
        employerId: SEED.employerId,
      },
    });

    await prisma.project.upsert({
      where: { id: SEED.ownProjectId },
      create: {
        id: SEED.ownProjectId,
        name: "Moja strona",
        stack: null,
        githubUrl: null,
        userId: SEED.userId,
        employerId: systemEmployerId,
      },
      update: {
        name: "Moja strona",
        employerId: systemEmployerId,
      },
    });

    await prisma.sheet.upsert({
      where: { id: SEED.sheetId },
      create: {
        id: SEED.sheetId,
        status: "active",
        userId: SEED.userId,
        projectId: SEED.projectId,
        projectName: "PoC Demo",
        spreadsheetId: "mock-spreadsheet-demo",
        spreadsheetUrl: "https://example.invalid/sheets/mock-spreadsheet-demo",
      },
      update: {
        status: "active",
        userId: SEED.userId,
        projectId: SEED.projectId,
        projectName: "PoC Demo",
        spreadsheetId: "mock-spreadsheet-demo",
        spreadsheetUrl: "https://example.invalid/sheets/mock-spreadsheet-demo",
      },
    });

    console.info(
      `Seed OK — login=${SEED.login} password=${SEED.password} projects=${SEED.projectId},${SEED.ownProjectId}`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

void main();
