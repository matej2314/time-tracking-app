import { ValidationPipe, type INestApplication } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import type { AdminStatistics } from "@time-tracking/shared";
import { AppModule } from "../../src/app.module";
import { ACCESS_COOKIE } from "../../src/auth/auth.constants";
import { HttpEnvelopeFilter } from "../../src/common/http-exception.filter";
import { PrismaService } from "../../src/prisma/prisma.service";

const PASSWORD = "RegPassword1!";
const ADMIN = "Admin@example.com";
const OTHER = "member@example.com";
const RESERVED = "reserved-admin@example.com";

describe("GET /statistics/admin", () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaService;
  let config: ConfigService;
  const previousEnv = process.env.NODE_ENV;

  // Tylko własne konta (reszta kaskadowo): inne suity korzystają z użytkownika z seeda.
  const deleteOwnUsers = () =>
    prisma.user.deleteMany({
      where: { login: { in: [ADMIN, OTHER, RESERVED] } },
    });

  const get = (path: string, headers: Record<string, string> = {}) =>
    fetch(`${baseUrl}${path}`, { headers });

  const post = (
    path: string,
    body: unknown,
    headers: Record<string, string> = {},
  ) =>
    fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
    });

  async function registerAndLogin(email: string): Promise<string> {
    const reg = await post("/auth/register", { email, password: PASSWORD });
    expect(reg.status).toBe(201);
    const login = await post("/auth/login", {
      login: email,
      password: PASSWORD,
    });
    const jar = login.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    expect(jar).toContain(`${ACCESS_COOKIE}=`);
    return jar;
  }

  async function isAdminOf(cookie: string): Promise<unknown> {
    const res = await get("/auth/me", { cookie });
    return ((await res.json()) as { user: { isAdmin: unknown } }).user.isAdmin;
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
    config = app.get(ConfigService);
  }, 60_000);

  afterAll(async () => {
    process.env.NODE_ENV = previousEnv;
    if (prisma) await deleteOwnUsers();
    if (app) await app.close();
  });

  it("enforces access, counts per user and reserves the admin address", async () => {
    process.env.NODE_ENV = "production";
    await deleteOwnUsers();
    config.set("ADMIN_EMAIL_ADDRESS", "");
    const adminJar = await registerAndLogin(ADMIN);
    const otherJar = await registerAndLogin(OTHER);

    expect(await isAdminOf(adminJar)).toBe(false);
    expect((await get("/statistics/admin", { cookie: adminJar })).status).toBe(403);

    config.set("ADMIN_EMAIL_ADDRESS", ADMIN.toLowerCase());
    expect(await isAdminOf(adminJar)).toBe(false);

    config.set("ADMIN_EMAIL_ADDRESS", ADMIN);
    expect(await isAdminOf(adminJar)).toBe(true);
    expect(await isAdminOf(otherJar)).toBe(false);

    const other = await prisma.user.findUniqueOrThrow({
      where: { login: OTHER },
    });
    const active = await prisma.project.create({
      data: { name: "Active", userId: other.id },
    });
    const removed = await prisma.project.create({
      data: { name: "Removed", userId: other.id, deletedAt: new Date() },
    });
    const at = (hhmm: string) => new Date(`2026-01-10T${hhmm}:00.000Z`);
    await prisma.tracking.create({
      data: {
        userId: other.id,
        projectId: active.id,
        startedAt: at("08:00"),
        stoppedAt: at("09:10"),
        intervals: {
          create: [
            { type: "work", startedAt: at("08:00"), endedAt: at("09:00") },
            { type: "pause", startedAt: at("09:00"), endedAt: at("09:10") },
          ],
        },
      },
    });
    await prisma.tracking.create({
      data: {
        userId: other.id,
        projectId: removed.id,
        startedAt: at("10:00"),
        stoppedAt: at("10:30"),
        intervals: {
          create: { type: "work", startedAt: at("10:00"), endedAt: at("10:30") },
        },
      },
    });
    const open = await prisma.tracking.create({
      data: {
        userId: other.id,
        projectId: active.id,
        startedAt: at("11:00"),
        intervals: { create: { type: "work", startedAt: at("11:00") } },
      },
    });

    const res = await get("/statistics/admin", { cookie: adminJar });
    expect(res.status).toBe(200);
    const body = (await res.json()) as AdminStatistics;
    expect(body.users).toHaveLength(await prisma.user.count());
    const own = body.users.filter((u) => [ADMIN, OTHER].includes(u.email));
    expect(own.map((u) => u.email)).toEqual([OTHER, ADMIN]);
    expect(own[0]).toEqual({
      userId: other.id,
      email: OTHER,
      projectCount: 1,
      workMs: 90 * 60_000,
      // z usuniętego projektu; otwarty `work` od 11:00 nie liczy się
      lastActivityAt: at("10:30").toISOString(),
      openSessionStartedAt: at("11:00").toISOString(),
      registeredAt: other.createdAt.toISOString(),
    });
    expect(own[1]).toMatchObject({
      projectCount: 0,
      workMs: 0,
      lastActivityAt: null,
      openSessionStartedAt: null,
    });

    const activityOf = async (email: string) => {
      const response = await get("/statistics/admin", { cookie: adminJar });
      const { users } = (await response.json()) as AdminStatistics;
      const user = users.find((u) => u.email === email);
      return [user?.lastActivityAt, user?.openSessionStartedAt];
    };

    // Konto tylko z `pause`.
    const adminUser = await prisma.user.findUniqueOrThrow({
      where: { login: ADMIN },
    });
    const pauseOnly = await prisma.project.create({
      data: { name: "Pause only", userId: adminUser.id },
    });
    await prisma.tracking.create({
      data: {
        userId: adminUser.id,
        projectId: pauseOnly.id,
        startedAt: at("07:00"),
        stoppedAt: at("07:10"),
        intervals: {
          create: { type: "pause", startedAt: at("07:00"), endedAt: at("07:10") },
        },
      },
    });
    expect(await activityOf(ADMIN)).toEqual([null, null]);

    // Sesja na pauzie.
    await prisma.trackingInterval.updateMany({
      where: { trackingId: open.id, endedAt: null },
      data: { endedAt: at("11:20") },
    });
    await prisma.trackingInterval.create({
      data: { trackingId: open.id, type: "pause", startedAt: at("11:20") },
    });
    expect(await activityOf(OTHER)).toEqual([
      at("11:20").toISOString(),
      at("11:00").toISOString(),
    ]);

    // Po stop; późniejsza `pause` nie przesuwa `lastActivityAt`.
    await prisma.trackingInterval.updateMany({
      where: { trackingId: open.id, endedAt: null },
      data: { endedAt: at("11:40") },
    });
    await prisma.tracking.update({
      where: { id: open.id },
      data: { stoppedAt: at("11:40") },
    });
    expect(await activityOf(OTHER)).toEqual([at("11:20").toISOString(), null]);

    expect((await get("/statistics/admin")).status).toBe(401);
    expect((await get("/statistics/admin", { cookie: otherJar })).status).toBe(403);

    const keyRes = await post(
      "/api-keys",
      { keyName: "admin-stats-key" },
      { cookie: adminJar },
    );
    expect(keyRes.status).toBe(201);
    const { plaintext } = (await keyRes.json()) as { plaintext: string };
    const authorization = `Bearer ${plaintext}`;
    expect((await get("/statistics/admin", { authorization })).status).toBe(401);
    expect(
      (await get("/statistics/admin", { authorization, cookie: adminJar })).status,
    ).toBe(401);

    config.set("ADMIN_EMAIL_ADDRESS", RESERVED);
    const reserved = await post("/auth/register", {
      email: RESERVED,
      password: PASSWORD,
    });
    expect(reserved.status).toBe(409);
    expect(await prisma.user.count({ where: { login: RESERVED } })).toBe(0);
  });
});
