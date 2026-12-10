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
    await prisma.task.deleteMany();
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

  it("integration_statistics_day_requires_auth_and_isolates_users", async () => {
    process.env.NODE_ENV = "production";
    await wipeUsersSubtree();

    const regA = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "stats-a@example.com",
        password: REGISTER_OK,
      }),
    });
    expect(regA.status).toBe(201);
    const regB = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "stats-b@example.com",
        password: REGISTER_OK,
      }),
    });
    expect(regB.status).toBe(201);

    const loginA = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        login: "stats-a@example.com",
        password: REGISTER_OK,
      }),
    });
    const jarA = cookieJarFromResponse(loginA);
    expect(jarA.includes(`${ACCESS_COOKIE}=`)).toBe(true);

    const createEmp = await fetch(`${baseUrl}/employers`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: jarA,
      },
      body: JSON.stringify({ name: "Stats A Emp" }),
    });
    expect(createEmp.status).toBe(201);
    const emp = (await createEmp.json()) as { id: string };

    const createProj = await fetch(`${baseUrl}/projects`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: jarA,
      },
      body: JSON.stringify({ name: "Stats A Proj", employerId: emp.id }),
    });
    expect(createProj.status).toBeGreaterThanOrEqual(200);
    expect(createProj.status).toBeLessThan(300);
    const proj = (await createProj.json()) as { id: string };

    const userA = await prisma.user.findUniqueOrThrow({
      where: { login: "stats-a@example.com" },
    });
    const from = new Date("2026-03-08T00:00:00.000Z");
    const to = new Date("2026-03-08T23:59:59.999Z");
    await prisma.tracking.create({
      data: {
        userId: userA.id,
        projectId: proj.id,
        startedAt: new Date("2026-03-08T10:00:00.000Z"),
        stoppedAt: new Date("2026-03-08T11:00:00.000Z"),
        intervals: {
          create: {
            type: "work",
            startedAt: new Date("2026-03-08T10:00:00.000Z"),
            endedAt: new Date("2026-03-08T11:00:00.000Z"),
          },
        },
      },
    });

    const qs = new URLSearchParams({
      from: from.toISOString(),
      to: to.toISOString(),
    });

    const anon = await fetch(`${baseUrl}/statistics/day?${qs.toString()}`);
    expect(anon.status).toBe(401);

    const loginB = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        login: "stats-b@example.com",
        password: REGISTER_OK,
      }),
    });
    const jarB = cookieJarFromResponse(loginB);

    const asB = await fetch(`${baseUrl}/statistics/day?${qs.toString()}`, {
      headers: { cookie: jarB },
    });
    expect(asB.status).toBe(200);
    const bodyB = (await asB.json()) as {
      workDurationMs: number;
      projects: unknown[];
    };
    expect(bodyB.workDurationMs).toBe(0);
    expect(bodyB.projects).toEqual([]);

    const asA = await fetch(`${baseUrl}/statistics/day?${qs.toString()}`, {
      headers: { cookie: jarA },
    });
    expect(asA.status).toBe(200);
    const bodyA = (await asA.json()) as { workDurationMs: number };
    expect(bodyA.workDurationMs).toBe(3_600_000);
  });
});
