import { PasswordHasher } from "@nestjs/authentication";
import { ValidationPipe, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { SEED } from "@time-tracking/db";
import cookieParser from "cookie-parser";
import { AppModule } from "../../src/app.module";
import { ACCESS_COOKIE } from "../../src/auth/auth.constants";
import { HttpEnvelopeFilter } from "../../src/common/http-exception.filter";
import { PrismaService } from "../../src/prisma/prisma.service";

const REGISTER_OK = "RegPassword1!";

function cookieJarFromResponse(res: Response): string {
  const headers = res.headers as Headers & { getSetCookie?: () => string[] };
  const setCookies: string[] =
    typeof headers.getSetCookie === "function"
      ? [...headers.getSetCookie()]
      : [];
  if (setCookies.length === 0) {
    const single = res.headers.get("set-cookie");
    if (single) {
      setCookies.push(single);
    }
  }
  return setCookies
    .map((c) => c.split(";")[0]?.trim())
    .filter((c): c is string => Boolean(c))
    .join("; ");
}

describe("user isolation", () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaService;
  const previousEnv = process.env.NODE_ENV;

  async function wipeUsersSubtree(): Promise<void> {
    await prisma.trackingInterval.deleteMany();
    await prisma.tracking.deleteMany();
    await prisma.sheet.deleteMany();
    await prisma.project.deleteMany();
    await prisma.employer.deleteMany();
    await prisma.user.deleteMany();
  }

  async function restoreSeedUser(): Promise<void> {
    const hasher = new PasswordHasher({ logN: 10 });
    const passwordHash = await hasher.hash(SEED.password);
    await prisma.user.create({
      data: {
        id: SEED.userId,
        login: SEED.login,
        passwordHash,
      },
    });
    await prisma.employer.create({
      data: {
        id: SEED.employerId,
        name: "Demo Employer",
        userId: SEED.userId,
      },
    });
    await prisma.project.create({
      data: {
        id: SEED.projectId,
        name: "Demo Project",
        userId: SEED.userId,
        employerId: SEED.employerId,
      },
    });
    await prisma.sheet.create({
      data: {
        id: SEED.sheetId,
        status: "active",
        userId: SEED.userId,
        projectId: SEED.projectId,
        spreadsheetId: "seed-sheet",
        spreadsheetUrl: "https://example.invalid/seed",
      },
    });
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalFilters(new HttpEnvelopeFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.listen(0, "127.0.0.1");
    baseUrl = await app.getUrl();
    prisma = app.get(PrismaService);
  }, 60_000);

  afterAll(async () => {
    process.env.NODE_ENV = previousEnv;
    if (prisma) {
      await wipeUsersSubtree();
      await restoreSeedUser();
    }
    if (app) {
      await app.close();
    }
  });

  it("integration_user_a_cannot_list_employer_of_user_b", async () => {
    process.env.NODE_ENV = "production";
    await wipeUsersSubtree();

    const regA = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "a@example.com", password: REGISTER_OK }),
    });
    expect(regA.status).toBe(201);
    const regB = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "b@example.com", password: REGISTER_OK }),
    });
    expect(regB.status).toBe(201);

    const loginA = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ login: "a@example.com", password: REGISTER_OK }),
    });
    const jarA = cookieJarFromResponse(loginA);
    expect(jarA.includes(`${ACCESS_COOKIE}=`)).toBe(true);

    const createEmp = await fetch(`${baseUrl}/employers`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: jarA,
      },
      body: JSON.stringify({ name: "Only A" }),
    });
    expect(createEmp.status).toBe(201);
    const emp = (await createEmp.json()) as { id: string };

    const loginB = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ login: "b@example.com", password: REGISTER_OK }),
    });
    const jarB = cookieJarFromResponse(loginB);

    const listB = await fetch(`${baseUrl}/employers`, {
      headers: { cookie: jarB },
    });
    expect(listB.status).toBe(200);
    const items = (await listB.json()) as Array<{ id: string }>;
    expect(items.map((e) => e.id)).not.toContain(emp.id);

    const getB = await fetch(`${baseUrl}/employers/${emp.id}`, {
      headers: { cookie: jarB },
    });
    expect(getB.status).toBe(404);
  });
});
