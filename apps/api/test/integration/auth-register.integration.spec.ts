import { PasswordHasher } from "@nestjs/authentication";
import { ValidationPipe, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { SEED } from "@time-tracking/db";
import cookieParser from "cookie-parser";
import { AppModule } from "../../src/app.module";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "../../src/auth/auth.constants";
import { HttpEnvelopeFilter } from "../../src/common/http-exception.filter";
import { PrismaService } from "../../src/prisma/prisma.service";

const REGISTER_OK = "RegPassword1!";

// Env (INTEGRATION_DB_URL → DATABASE_URL, JWT_SECRET) is set in setup-env.cjs
// before this file imports AppModule (ConfigModule.forRoot validates at import).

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

function hasCookie(jar: string, name: string): boolean {
  return jar.split("; ").some((part) => part.startsWith(`${name}=`));
}

describe("auth register", () => {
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

  it("integration_register_production_creates_user_without_session_cookies", async () => {
    process.env.NODE_ENV = "production";
    await wipeUsersSubtree();

    const res = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "owner@example.com",
        password: REGISTER_OK,
      }),
    });
    expect(res.status).toBe(201);
    const jar = cookieJarFromResponse(res);
    expect(hasCookie(jar, ACCESS_COOKIE)).toBe(false);
    expect(hasCookie(jar, REFRESH_COOKIE)).toBe(false);

    const row = await prisma.user.findUnique({
      where: { login: "owner@example.com" },
    });
    expect(row).toBeTruthy();
    expect(row!.passwordHash).not.toBe(REGISTER_OK);
    expect(row!.passwordHash.length).toBeGreaterThan(20);

    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        login: "owner@example.com",
        password: REGISTER_OK,
      }),
    });
    expect(loginRes.status).toBe(200);
    const loginJar = cookieJarFromResponse(loginRes);
    expect(hasCookie(loginJar, ACCESS_COOKIE)).toBe(true);
  });

  async function registerProduction(
    email: string,
    password: string,
  ): Promise<Response> {
    return fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
  }

  async function wipeAndSeedOwner(): Promise<void> {
    await wipeUsersSubtree();
    const seed = await registerProduction("owner@example.com", REGISTER_OK);
    expect(seed.status).toBe(201);
  }

  it("integration_register_second_unique_user_succeeds", async () => {
    process.env.NODE_ENV = "production";
    await wipeAndSeedOwner();

    const res = await registerProduction("second@example.com", REGISTER_OK);
    expect(res.status).toBe(201);
    const jar = cookieJarFromResponse(res);
    expect(hasCookie(jar, ACCESS_COOKIE)).toBe(false);
    expect(hasCookie(jar, REFRESH_COOKIE)).toBe(false);

    const row = await prisma.user.findUnique({
      where: { login: "second@example.com" },
    });
    expect(row).toBeTruthy();
    expect(await prisma.user.count()).toBe(2);
  });

  it("integration_register_duplicate_email_conflict", async () => {
    process.env.NODE_ENV = "production";
    await wipeAndSeedOwner();

    const res = await registerProduction("owner@example.com", "OtherSecret1!");
    expect(res.status).toBe(409);
    const body = (await res.json()) as { statusCode: number; message: string };
    expect(body.statusCode).toBe(409);
  });

  it("integration_register_weak_password_returns_400_not_409", async () => {
    process.env.NODE_ENV = "production";
    await wipeUsersSubtree();

    const res = await registerProduction("weak@example.com", "secret12");
    expect(res.status).toBe(400);
    const body = (await res.json()) as { statusCode: number; message: string };
    expect(body.statusCode).toBe(400);
    expect(typeof body.message).toBe("string");
    expect(body.message.length).toBeGreaterThan(0);
    expect(await prisma.user.count()).toBe(0);
  });
  it("integration_register_unavailable_outside_production", async () => {
    process.env.NODE_ENV = "development";
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "dev@example.com",
        password: REGISTER_OK,
      }),
    });
    expect(res.status).toBe(404);
  });

  it("integration_login_seed_weak_password_still_succeeds", async () => {
    process.env.NODE_ENV = "development";
    // SEED.password === "demo1234" — fails register policy, must still login
    await wipeUsersSubtree();
    await restoreSeedUser();

    const res = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ login: SEED.login, password: SEED.password }),
    });
    expect(res.status).toBe(200);
    const jar = cookieJarFromResponse(res);
    expect(hasCookie(jar, ACCESS_COOKIE)).toBe(true);
    expect(hasCookie(jar, REFRESH_COOKIE)).toBe(true);
  });
});
