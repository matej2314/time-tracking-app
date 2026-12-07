import { PasswordHasher } from "@nestjs/authentication";
import { PrismaClient } from "@prisma/client";
import { SEED } from "../src/index";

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

    await prisma.employer.upsert({
      where: { id: SEED.employerId },
      create: {
        id: SEED.employerId,
        name: "self",
        userId: SEED.userId,
      },
      update: { name: "self" },
    });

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
      `Seed OK — login=${SEED.login} password=${SEED.password} project=${SEED.projectId}`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

void main();
