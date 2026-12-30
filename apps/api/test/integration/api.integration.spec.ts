import { ValidationPipe, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { SEED } from "@time-tracking/db";
import cookieParser from "cookie-parser";
import ExcelJS from "exceljs";
import { AppModule } from "../../src/app.module";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "../../src/auth/auth.constants";
import { HttpEnvelopeFilter } from "../../src/common/http-exception.filter";
import { PrismaService } from "../../src/prisma/prisma.service";
import { QueueService } from "../../src/queue/queue.service";

// Env (INTEGRATION_DB_URL → DATABASE_URL, JWT_SECRET) is set in setup-env.cjs
// before this file imports AppModule (ConfigModule.forRoot validates at import).

type SessionBody = {
  status: "running" | "paused" | "stopped";
  trackingId: string;
  projectId: string;
};

type IntervalItemBody = {
  projectName: string;
  employerName: string;
  type: string;
  durationMs: number;
  startedAt: string;
};

type IntervalsBody = {
  items: IntervalItemBody[];
  meta: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
};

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

describe("API integration", () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaService;

  async function ensureSeed(): Promise<void> {
    const user = await prisma.user.findUnique({ where: { id: SEED.userId } });
    const project = await prisma.project.findUnique({
      where: { id: SEED.projectId },
    });
    if (!user || !project) {
      throw new Error(
        "Seed data missing — run: pnpm --filter @time-tracking/db seed",
      );
    }
  }

  async function clearUserTrackings(): Promise<void> {
    await prisma.tracking.deleteMany({ where: { userId: SEED.userId } });
  }

  async function login(): Promise<string> {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        login: SEED.login,
        password: SEED.password,
      }),
    });
    expect(res.status).toBeGreaterThanOrEqual(200);
    expect(res.status).toBeLessThan(300);
    const jar = cookieJarFromResponse(res);
    expect(hasCookie(jar, ACCESS_COOKIE)).toBe(true);
    expect(hasCookie(jar, REFRESH_COOKIE)).toBe(true);
    return jar;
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
    await ensureSeed();
  }, 60_000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  beforeEach(async () => {
    if (prisma) {
      await clearUserTrackings();
    }
  });

  it("integration_login_sets_auth_cookies", async () => {
    await login();
  });

  it("integration_auth_refresh_renews_cookies", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/auth/refresh`, {
      method: "POST",
      headers: { cookie },
    });
    expect(res.status).toBe(200);
    const jar = cookieJarFromResponse(res);
    expect(hasCookie(jar, ACCESS_COOKIE)).toBe(true);
    expect(hasCookie(jar, REFRESH_COOKIE)).toBe(true);
  });

  it("integration_auth_logout_clears_cookies", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/auth/logout`, {
      method: "POST",
      headers: { cookie },
    });
    expect(res.status).toBe(204);
    const jar = cookieJarFromResponse(res);
    // Express clearCookie → Set-Cookie with Max-Age=0 / past Expires for both names
    expect(hasCookie(jar, ACCESS_COOKIE)).toBe(true);
    expect(hasCookie(jar, REFRESH_COOKIE)).toBe(true);
    const after = await fetch(`${baseUrl}/tracking/active`);
    expect(after.status).toBe(401);
  });

  it("integration_auth_me_returns_user_with_session", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/auth/me`, {
      headers: { cookie },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      user: {
        id: string;
        login: string;
        hasSheetsCredential: boolean;
      };
    };
    expect(body.user.login).toBe(SEED.login);
    expect(typeof body.user.id).toBe("string");
    expect(body.user.id.length).toBeGreaterThan(0);
    expect(typeof body.user.hasSheetsCredential).toBe("boolean");
    const userKeys = Object.keys(body.user).sort();
    expect(userKeys).toEqual(
      ["hasSheetsCredential", "id", "isAdmin", "login"].sort(),
    );
    expect(JSON.stringify(body)).not.toMatch(/googleRefreshToken/i);
  });

  it("integration_auth_me_rejects_without_session", async () => {
    const res = await fetch(`${baseUrl}/auth/me`);
    expect(res.status).toBe(401);
    const body = (await res.json()) as { statusCode: number; message: string };
    expect(body.statusCode).toBe(401);
    expect(typeof body.message).toBe("string");
  });

  it("integration_api_keys_cookie_crud_and_bearer_auth", async () => {
    const cookie = await login();
    await prisma.apiKey.deleteMany({ where: { userId: SEED.userId } });
    const stamp = Date.now();

    const createRes = await fetch(`${baseUrl}/api-keys`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ keyName: `mcp-${stamp}` }),
    });
    expect([200, 201]).toContain(createRes.status);
    const created = (await createRes.json()) as {
      keyId: string;
      keyName: string;
      createdAt: string;
      plaintext: string;
    };
    expect(created.plaintext.startsWith("ttak_")).toBe(true);
    expect(created.keyId).toBeTruthy();

    const stored = await prisma.apiKey.findUnique({
      where: { id: created.keyId },
      select: { keyHash: true },
    });
    expect(stored?.keyHash).toBeTruthy();
    expect(stored!.keyHash.includes("$scrypt$")).toBe(false);
    expect(stored!.keyHash.includes("ln=")).toBe(false);

    const listRes = await fetch(`${baseUrl}/api-keys`, { headers: { cookie } });
    expect(listRes.status).toBe(200);
    const listed = (await listRes.json()) as Array<Record<string, unknown>>;
    expect(listed.some((k) => k.keyId === created.keyId)).toBe(true);
    expect(listed.every((k) => !("plaintext" in k) && !("keyHash" in k))).toBe(
      true,
    );

    const me = await fetch(`${baseUrl}/auth/me`, {
      headers: { authorization: `Bearer ${created.plaintext}` },
    });
    expect(me.status).toBe(200);
    await expect(me.json()).resolves.toMatchObject({
      user: { id: SEED.userId, login: SEED.login },
    });

    const bearerOk = await fetch(`${baseUrl}/tracking/active`, {
      headers: { authorization: `Bearer ${created.plaintext}` },
    });
    expect([200, 204]).toContain(bearerOk.status);

    const bearerOnKeys = await fetch(`${baseUrl}/api-keys`, {
      headers: { authorization: `Bearer ${created.plaintext}` },
    });
    expect(bearerOnKeys.status).toBe(401);

    const deleteRes = await fetch(`${baseUrl}/api-keys/${created.keyId}`, {
      method: "DELETE",
      headers: { cookie },
    });
    expect(deleteRes.status).toBe(204);

    const foreignDelete = await fetch(
      `${baseUrl}/api-keys/99999999-9999-4999-8999-999999999999`,
      { method: "DELETE", headers: { cookie } },
    );
    expect(foreignDelete.status).toBe(404);

    await prisma.apiKey.deleteMany({ where: { userId: SEED.userId } });
    const uniqueName = `lim-${stamp}`;
    for (const suffix of ["a", "b", "c"]) {
      const res = await fetch(`${baseUrl}/api-keys`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ keyName: `${uniqueName}-${suffix}` }),
      });
      expect([200, 201]).toContain(res.status);
    }
    const fourth = await fetch(`${baseUrl}/api-keys`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ keyName: `${uniqueName}-d` }),
    });
    expect(fourth.status).toBe(409);

    await prisma.apiKey.deleteMany({ where: { userId: SEED.userId } });
    const clashName = `dup-${stamp}`;
    const firstDup = await fetch(`${baseUrl}/api-keys`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ keyName: clashName }),
    });
    expect([200, 201]).toContain(firstDup.status);
    const clash = await fetch(`${baseUrl}/api-keys`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ keyName: clashName }),
    });
    expect(clash.status).toBe(409);
  });

  it("integration_bearer_wrong_key_returns_401", async () => {
    const res = await fetch(`${baseUrl}/tracking/active`, {
      headers: { authorization: "Bearer wrong-key" },
    });
    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toMatchObject({
      statusCode: 401,
      message: expect.any(String),
    });
  });

  it("integration_bearer_wrong_key_does_not_fall_back_to_cookie", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/tracking/active`, {
      headers: {
        cookie,
        authorization: "Bearer wrong-key",
      },
    });
    expect(res.status).toBe(401);
  });

  it("integration_health_and_metrics_without_auth", async () => {
    const health = await fetch(`${baseUrl}/health`);
    const metrics = await fetch(`${baseUrl}/metrics`);
    expect(health.status).toBeLessThan(500);
    expect(metrics.status).toBe(200);
  });

  it("integration_sheets_oauth_start_without_auth_returns_401", async () => {
    const res = await fetch(`${baseUrl}/integrations/sheets/start`);
    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toMatchObject({
      statusCode: 401,
      message: expect.any(String),
    });
  });

  it("integration_tracking_start_pause_resume_stop", async () => {
    const cookie = await login();

    const startRes = await fetch(`${baseUrl}/tracking/start`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({ projectId: SEED.projectId }),
    });
    expect(startRes.status).toBe(201);
    const started = (await startRes.json()) as SessionBody;
    expect(started.status).toBe("running");

    const pauseRes = await fetch(`${baseUrl}/tracking/pause`, {
      method: "POST",
      headers: { cookie },
    });
    expect(pauseRes.status).toBe(201);
    expect(((await pauseRes.json()) as SessionBody).status).toBe("paused");

    const resumeRes = await fetch(`${baseUrl}/tracking/resume`, {
      method: "POST",
      headers: { cookie },
    });
    expect(resumeRes.status).toBe(201);
    expect(((await resumeRes.json()) as SessionBody).status).toBe("running");

    const stopRes = await fetch(`${baseUrl}/tracking/stop`, {
      method: "POST",
      headers: { cookie },
    });
    expect(stopRes.status).toBe(201);
    expect(((await stopRes.json()) as SessionBody).status).toBe("stopped");

    const activeRes = await fetch(`${baseUrl}/tracking/active`, {
      headers: { cookie },
    });
    expect(activeRes.status).toBe(204);

    const row = await prisma.tracking.findFirst({
      where: { userId: SEED.userId, stoppedAt: { not: null } },
      orderBy: { stoppedAt: "desc" },
    });
    expect(row).toBeTruthy();
    expect(row?.isSynced).toBe(false);
  });

  it("integration_second_start_while_active_returns_403", async () => {
    const cookie = await login();

    const first = await fetch(`${baseUrl}/tracking/start`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({ projectId: SEED.projectId }),
    });
    expect(first.status).toBe(201);

    const second = await fetch(`${baseUrl}/tracking/start`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({ projectId: SEED.projectId }),
    });
    expect(second.status).toBe(403);
    const body: unknown = await second.json();
    expect(body).toMatchObject({
      statusCode: 403,
      message: expect.any(String),
      code: "ACTIVE_SESSION_EXISTS",
    });
    expect(body).not.toHaveProperty("error");
  });

  it("integration_parallel_start_only_one_succeeds", async () => {
    const cookie = await login();
    const headers = {
      "content-type": "application/json",
      cookie,
    };
    const body = JSON.stringify({ projectId: SEED.projectId });

    const [a, b] = await Promise.all([
      fetch(`${baseUrl}/tracking/start`, { method: "POST", headers, body }),
      fetch(`${baseUrl}/tracking/start`, { method: "POST", headers, body }),
    ]);

    const statuses = [a.status, b.status];
    const ok = statuses.filter((s) => s >= 200 && s < 300);
    const forbidden = statuses.filter((s) => s === 403);
    expect(ok).toHaveLength(1);
    expect(forbidden).toHaveLength(1);
  });

  it("integration_tracking_without_auth_returns_401", async () => {
    const res = await fetch(`${baseUrl}/tracking/start`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectId: SEED.projectId }),
    });
    expect(res.status).toBe(401);
  });

  it("integration_intervals_list_after_stop", async () => {
    const cookie = await login();

    await fetch(`${baseUrl}/tracking/start`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({ projectId: SEED.projectId }),
    });
    await fetch(`${baseUrl}/tracking/stop`, {
      method: "POST",
      headers: { cookie },
    });

    const res = await fetch(`${baseUrl}/intervals?page=1&pageSize=10`, {
      headers: { cookie },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as IntervalsBody;
    expect(body.items.length).toBeGreaterThanOrEqual(1);
    expect(body.meta.pageSize).toBe(10);
    const item = body.items[0];
    expect(item).toBeDefined();
    expect(item?.projectName).toBeTruthy();
    expect(item?.employerName).toBeTruthy();
    expect(["work", "pause"]).toContain(item?.type);
    expect(item?.durationMs).toBeGreaterThanOrEqual(0);
    expect(item?.startedAt).toMatch(/Z$/);

    const filtered = await fetch(
      `${baseUrl}/intervals?projectId=${SEED.projectId}&type=work&pageSize=10`,
      { headers: { cookie } },
    );
    expect(filtered.status).toBe(200);
    const filteredBody = (await filtered.json()) as IntervalsBody;
    expect(filteredBody.items.length).toBeGreaterThanOrEqual(1);
    expect(filteredBody.items.every((row) => row.type === "work")).toBe(true);

    const byEmployer = await fetch(
      `${baseUrl}/intervals?employerId=${SEED.employerId}&pageSize=10`,
      { headers: { cookie } },
    );
    expect(byEmployer.status).toBe(200);
    const employerBody = (await byEmployer.json()) as IntervalsBody;
    expect(employerBody.items.length).toBeGreaterThanOrEqual(1);

    const ranged = await fetch(
      `${baseUrl}/intervals?from=2020-01-01T00:00:00.000Z&to=2099-01-01T00:00:00.000Z&pageSize=10`,
      { headers: { cookie } },
    );
    expect(ranged.status).toBe(200);
    expect(
      ((await ranged.json()) as IntervalsBody).items.length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("integration_intervals_invalid_page_size_returns_400", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/intervals?pageSize=7`, {
      headers: { cookie },
    });
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toMatchObject({
      statusCode: 400,
      message: expect.anything(),
    });
  });

  it("integration_export_xlsx_after_stop", async () => {
    const cookie = await login();

    await fetch(`${baseUrl}/tracking/start`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({ projectId: SEED.projectId }),
    });
    await fetch(`${baseUrl}/tracking/stop`, {
      method: "POST",
      headers: { cookie },
    });

    const res = await fetch(`${baseUrl}/export`, { headers: { cookie } });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type") ?? "").toContain(
      "spreadsheetml.sheet",
    );
    const bytes = Buffer.from(await res.arrayBuffer());
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);

    const workbook = new ExcelJS.Workbook();
    // exceljs typings: load accepts Buffer; Node Buffer is Uint8Array subclass
    await workbook.xlsx.load(bytes);
    const sheet = workbook.getWorksheet("Intervals");
    expect(sheet).toBeDefined();
    // header + ≥1 data row after start/stop
    expect(sheet!.rowCount).toBeGreaterThanOrEqual(2);
    expect(sheet!.getRow(2).getCell(3).value).toBe("work");

    const filtered = await fetch(
      `${baseUrl}/export?projectId=${SEED.projectId}&from=2020-01-01T00:00:00.000Z&to=2099-01-01T00:00:00.000Z`,
      { headers: { cookie } },
    );
    expect(filtered.status).toBe(200);
    const filteredBytes = Buffer.from(await filtered.arrayBuffer());
    expect(filteredBytes[0]).toBe(0x50);
    const filteredBook = new ExcelJS.Workbook();
    await filteredBook.xlsx.load(filteredBytes);
    expect(
      filteredBook.getWorksheet("Intervals")!.rowCount,
    ).toBeGreaterThanOrEqual(2);
  });

  it("integration_export_requires_auth", async () => {
    const res = await fetch(`${baseUrl}/export`);
    expect(res.status).toBe(401);
  });

  it("integration_export_invalid_project_id_returns_400", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/export?projectId=not-a-uuid`, {
      headers: { cookie },
    });
    expect(res.status).toBe(400);
  });

  it("integration_employers_list_with_auth", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/employers`, {
      headers: { cookie },
    });
    expect(res.status).toBe(200);
    const body: unknown = await res.json();
    expect(Array.isArray(body)).toBe(true);
  });

  it("integration_sheets_list_with_auth", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/sheets`, {
      headers: { cookie },
    });
    expect(res.status).toBe(200);
    const body: unknown = await res.json();
    expect(Array.isArray(body)).toBe(true);
    expect(
      (body as { status: string }[]).every(
        (row) => row.status === "active" || row.status === "archived",
      ),
    ).toBe(true);
  });

  it("integration_sheets_list_paginated_returns_items_meta", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/sheets?page=1&pageSize=10`, {
      headers: { cookie },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      items: Array<{ syncedSessionCount: number | null; status: string }>;
      meta: {
        page: number;
        pageSize: number;
        totalItems: number;
        totalPages: number;
        totalActive: number;
      };
    };
    expect(Array.isArray(body.items)).toBe(true);
    expect(body.meta.page).toBe(1);
    expect(body.meta.pageSize).toBe(10);
    expect(typeof body.meta.totalItems).toBe("number");
    expect(typeof body.meta.totalPages).toBe("number");
    expect(typeof body.meta.totalActive).toBe("number");
    expect(
      body.items.every((row) =>
        row.status === "archived"
          ? row.syncedSessionCount === null
          : typeof row.syncedSessionCount === "number",
      ),
    ).toBe(true);
  });

  it("integration_sheets_list_only_page_returns_400", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/sheets?page=1`, {
      headers: { cookie },
    });
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toMatchObject({
      statusCode: 400,
      message: expect.anything(),
    });
  });

  it("integration_sheets_list_only_page_size_returns_400", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/sheets?pageSize=10`, {
      headers: { cookie },
    });
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toMatchObject({
      statusCode: 400,
      message: expect.anything(),
    });
  });

  it("integration_sheets_list_invalid_page_size_returns_400", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/sheets?page=1&pageSize=7`, {
      headers: { cookie },
    });
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toMatchObject({
      statusCode: 400,
      message: expect.anything(),
    });
  });

  it("integration_sheets_list_without_auth_returns_401", async () => {
    const res = await fetch(`${baseUrl}/sheets`);
    expect(res.status).toBe(401);
  });

  it("integration_sheets_delete_active_enqueues_and_keeps_project", async () => {
    const cookie = await login();
    const queue = app.get(QueueService);

    const createRes = await fetch(`${baseUrl}/projects`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({
        name: `tmp-sheet-del-active-${Date.now()}`,
        employerId: SEED.employerId,
      }),
    });
    expect(createRes.status).toBeGreaterThanOrEqual(200);
    expect(createRes.status).toBeLessThan(300);
    const created = (await createRes.json()) as { id: string };

    const sheet = await prisma.sheet.create({
      data: {
        status: "active",
        userId: SEED.userId,
        projectId: created.id,
        spreadsheetId: `integration-del-active-${created.id}`,
        spreadsheetUrl: `https://example.invalid/sheets/${created.id}`,
      },
    });

    queue.drainMemoryDeleteJobs();
    const delRes = await fetch(`${baseUrl}/sheets/${sheet.id}`, {
      method: "DELETE",
      headers: { cookie },
    });
    expect(delRes.status).toBe(204);

    expect(
      await prisma.sheet.findUnique({ where: { id: sheet.id } }),
    ).toBeNull();
    expect(
      await prisma.project.findUnique({ where: { id: created.id } }),
    ).not.toBeNull();

    expect(queue.drainMemoryDeleteJobs()).toEqual([
      {
        sheetId: sheet.id,
        spreadsheetId: sheet.spreadsheetId,
        userId: SEED.userId,
        projectId: created.id,
      },
    ]);

    await fetch(`${baseUrl}/projects/${created.id}`, {
      method: "DELETE",
      headers: { cookie },
    });
  });

  it("integration_sheets_delete_archived_enqueues_without_project_id", async () => {
    const cookie = await login();
    const queue = app.get(QueueService);

    const sheet = await prisma.sheet.create({
      data: {
        status: "archived",
        userId: SEED.userId,
        projectId: null,
        spreadsheetId: `integration-del-archived-${Date.now()}`,
        spreadsheetUrl: "https://example.invalid/sheets/archived-del",
      },
    });

    queue.drainMemoryDeleteJobs();
    const delRes = await fetch(`${baseUrl}/sheets/${sheet.id}`, {
      method: "DELETE",
      headers: { cookie },
    });
    expect(delRes.status).toBe(204);
    expect(
      await prisma.sheet.findUnique({ where: { id: sheet.id } }),
    ).toBeNull();
    expect(queue.drainMemoryDeleteJobs()).toEqual([
      {
        sheetId: sheet.id,
        spreadsheetId: sheet.spreadsheetId,
        userId: SEED.userId,
      },
    ]);
  });

  it("integration_sheets_delete_missing_returns_404_envelope", async () => {
    const cookie = await login();
    const res = await fetch(
      `${baseUrl}/sheets/44444444-4444-4444-8444-444444449999`,
      {
        method: "DELETE",
        headers: { cookie },
      },
    );
    expect(res.status).toBe(404);
    const body: unknown = await res.json();
    expect(body).toMatchObject({
      statusCode: 404,
      message: expect.any(String),
    });
    expect(body).not.toHaveProperty("error");
  });

  it("integration_sheets_delete_without_auth_returns_401", async () => {
    const res = await fetch(
      `${baseUrl}/sheets/44444444-4444-4444-8444-444444449999`,
      { method: "DELETE" },
    );
    expect(res.status).toBe(401);
  });

  it("integration_project_create_enqueues_sheets_create", async () => {
    const cookie = await login();
    const queue = app.get(QueueService);
    queue.drainMemoryCreateJobs();
    const res = await fetch(`${baseUrl}/projects`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({
        name: `tmp-${Date.now()}`,
        employerId: SEED.employerId,
      }),
    });
    expect(res.status).toBeGreaterThanOrEqual(200);
    expect(res.status).toBeLessThan(300);
    const body = (await res.json()) as { id: string };
    const jobs = queue.drainMemoryCreateJobs();
    expect(jobs.some((j) => j.projectId === body.id)).toBe(true);
    await fetch(`${baseUrl}/projects/${body.id}`, {
      method: "DELETE",
      headers: { cookie },
    });
  });

  it("integration_project_patch_name_and_self", async () => {
    const cookie = await login();
    const name = `tmp-patch-${Date.now()}`;
    const renamed = `${name}-renamed`;

    const createRes = await fetch(`${baseUrl}/projects`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({
        name,
        employerId: SEED.employerId,
      }),
    });
    expect(createRes.status).toBeGreaterThanOrEqual(200);
    expect(createRes.status).toBeLessThan(300);
    const created = (await createRes.json()) as { id: string };

    const patchRes = await fetch(`${baseUrl}/projects/${created.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ name: renamed, self: true }),
    });
    expect(patchRes.status).toBeGreaterThanOrEqual(200);
    expect(patchRes.status).toBeLessThan(300);
    const patched = (await patchRes.json()) as {
      name: string;
      employerName: string;
    };
    expect(patched.name).toBe(renamed);
    expect(patched.employerName).toBe("projekt własny");

    const listRes = await fetch(`${baseUrl}/projects`, {
      headers: { cookie },
    });
    expect(listRes.status).toBeGreaterThanOrEqual(200);
    expect(listRes.status).toBeLessThan(300);
    const list = (await listRes.json()) as Array<{
      id: string;
      name: string;
      employerName: string;
    }>;
    const row = list.find((p) => p.id === created.id);
    expect(row?.name).toBe(renamed);
    expect(row?.employerName).toBe("projekt własny");

    await fetch(`${baseUrl}/projects/${created.id}`, {
      method: "DELETE",
      headers: { cookie },
    });
  });

  it("integration_project_tasks_create_patch_and_soft_delete", async () => {
    const cookie = await login();
    const name = `tmp-tasks-${Date.now()}`;

    const createRes = await fetch(`${baseUrl}/projects`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({
        name,
        employerId: SEED.employerId,
        tasks: [
          { taskName: "Keep", taskDescription: "a" },
          { taskName: "Drop" },
        ],
      }),
    });
    expect(createRes.status).toBeGreaterThanOrEqual(200);
    expect(createRes.status).toBeLessThan(300);
    const created = (await createRes.json()) as {
      id: string;
      tasks: Array<{ taskId: string; taskName: string }>;
    };
    expect(created.tasks).toHaveLength(2);
    const keep = created.tasks.find((t) => t.taskName === "Keep");
    const drop = created.tasks.find((t) => t.taskName === "Drop");
    expect(keep).toBeDefined();
    expect(drop).toBeDefined();

    const patchRes = await fetch(`${baseUrl}/projects/${created.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({
        tasks: [
          {
            taskId: keep!.taskId,
            taskName: "Keep-renamed",
            taskDescription: "b",
          },
          { taskName: "New" },
        ],
      }),
    });
    expect(patchRes.status).toBeGreaterThanOrEqual(200);
    expect(patchRes.status).toBeLessThan(300);
    const patched = (await patchRes.json()) as {
      tasks: Array<{ taskId: string; taskName: string }>;
    };
    expect(patched.tasks.map((t) => t.taskName).sort()).toEqual([
      "Keep-renamed",
      "New",
    ]);

    const dropped = await prisma.task.findUnique({
      where: { id: drop!.taskId },
    });
    expect(dropped?.deletedAt).not.toBeNull();

    const patchPartial = await fetch(`${baseUrl}/projects/${created.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ name: `${name}-x` }),
    });
    expect(patchPartial.status).toBeGreaterThanOrEqual(200);
    expect(patchPartial.status).toBeLessThan(300);
    const afterPartial = (await patchPartial.json()) as {
      tasks: Array<{ taskName: string }>;
    };
    expect(afterPartial.tasks.map((t) => t.taskName).sort()).toEqual([
      "Keep-renamed",
      "New",
    ]);

    const delRes = await fetch(`${baseUrl}/projects/${created.id}`, {
      method: "DELETE",
      headers: { cookie },
    });
    expect(delRes.status).toBe(204);

    const soft = await prisma.project.findUnique({ where: { id: created.id } });
    expect(soft?.deletedAt).not.toBeNull();

    const listRes = await fetch(`${baseUrl}/projects`, { headers: { cookie } });
    const list = (await listRes.json()) as Array<{ id: string }>;
    expect(list.some((p) => p.id === created.id)).toBe(false);

    const getRes = await fetch(`${baseUrl}/projects/${created.id}`, {
      headers: { cookie },
    });
    expect(getRes.status).toBe(404);
  });

  it("integration_tracking_start_with_taskId", async () => {
    const cookie = await login();
    await clearUserTrackings();

    const createRes = await fetch(`${baseUrl}/projects`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({
        name: `tmp-start-task-${Date.now()}`,
        employerId: SEED.employerId,
        tasks: [{ taskName: "Active" }],
      }),
    });
    expect(createRes.status).toBeGreaterThanOrEqual(200);
    expect(createRes.status).toBeLessThan(300);
    const created = (await createRes.json()) as {
      id: string;
      tasks: Array<{ taskId: string }>;
    };
    const taskId = created.tasks[0]?.taskId;
    expect(taskId).toBeDefined();

    const startOk = await fetch(`${baseUrl}/tracking/start`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ projectId: created.id, taskId }),
    });
    expect(startOk.status).toBe(201);
    await fetch(`${baseUrl}/tracking/stop`, {
      method: "POST",
      headers: { cookie },
    });

    const startMissing = await fetch(`${baseUrl}/tracking/start`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({
        projectId: created.id,
        taskId: "55555555-5555-4555-8555-555555559999",
      }),
    });
    expect(startMissing.status).toBe(404);

    await prisma.task.update({
      where: { id: taskId! },
      data: { deletedAt: new Date() },
    });
    const startSoftDeleted = await fetch(`${baseUrl}/tracking/start`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ projectId: created.id, taskId }),
    });
    expect(startSoftDeleted.status).toBe(404);

    await fetch(`${baseUrl}/projects/${created.id}`, {
      method: "DELETE",
      headers: { cookie },
    });
    await clearUserTrackings();
  });

  it("integration_project_delete_archives_sheet_without_delete_job", async () => {
    const cookie = await login();
    const queue = app.get(QueueService);
    const projectName = `tmp-sheet-${Date.now()}`;

    const createRes = await fetch(`${baseUrl}/projects`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({
        name: projectName,
        employerId: SEED.employerId,
      }),
    });
    expect(createRes.status).toBeGreaterThanOrEqual(200);
    expect(createRes.status).toBeLessThan(300);
    const created = (await createRes.json()) as { id: string };

    const sheet = await prisma.sheet.create({
      data: {
        status: "active",
        userId: SEED.userId,
        projectId: created.id,
        spreadsheetId: `integration-sheet-${created.id}`,
        spreadsheetUrl: `https://example.invalid/sheets/${created.id}`,
      },
    });

    queue.drainMemoryDeleteJobs();
    const delRes = await fetch(`${baseUrl}/projects/${created.id}`, {
      method: "DELETE",
      headers: { cookie },
    });
    expect(delRes.status).toBeGreaterThanOrEqual(200);
    expect(delRes.status).toBeLessThan(300);
    expect(queue.drainMemoryDeleteJobs()).toHaveLength(0);

    const archived = await prisma.sheet.findUnique({ where: { id: sheet.id } });
    expect(archived?.status).toBe("archived");
    expect(archived?.projectId).toBeNull();
    expect(archived?.projectName).toBe(projectName);

    const soft = await prisma.project.findUnique({ where: { id: created.id } });
    expect(soft?.deletedAt).not.toBeNull();
  });

  it("integration_login_short_password_returns_400_envelope", async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ login: SEED.login, password: "ab" }),
    });
    expect(res.status).toBe(400);
    const body: unknown = await res.json();
    expect(body).toMatchObject({
      statusCode: 400,
      message: expect.any(String),
    });
    expect(body).not.toHaveProperty("error");
  });

  it("integration_broken_access_cookie_returns_401_envelope", async () => {
    const res = await fetch(`${baseUrl}/tracking/active`, {
      headers: { cookie: `${ACCESS_COOKIE}=not.a.valid.jwt` },
    });
    expect(res.status).toBe(401);
    const body: unknown = await res.json();
    expect(body).toMatchObject({
      statusCode: 401,
      message: expect.any(String),
    });
    expect(body).not.toHaveProperty("error");
  });

  it("integration_tracking_pause_resume_wrong_state_returns_400_envelope", async () => {
    const cookie = await login();

    const pauseNoSession = await fetch(`${baseUrl}/tracking/pause`, {
      method: "POST",
      headers: { cookie },
    });
    expect(pauseNoSession.status).toBe(400);
    const pauseBody: unknown = await pauseNoSession.json();
    expect(pauseBody).toMatchObject({
      statusCode: 400,
      message: expect.any(String),
    });
    expect(pauseBody).not.toHaveProperty("error");

    const startRes = await fetch(`${baseUrl}/tracking/start`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({ projectId: SEED.projectId }),
    });
    expect(startRes.status).toBe(201);

    const resumeWhileRunning = await fetch(`${baseUrl}/tracking/resume`, {
      method: "POST",
      headers: { cookie },
    });
    expect(resumeWhileRunning.status).toBe(400);
    const resumeBody: unknown = await resumeWhileRunning.json();
    expect(resumeBody).toMatchObject({
      statusCode: 400,
      message: expect.any(String),
    });
    expect(resumeBody).not.toHaveProperty("error");
  });

  it("integration_tracking_stop_enqueues_sheets_sync_job", async () => {
    const cookie = await login();
    const queue = app.get(QueueService);
    queue.drainMemoryJobs();

    const startRes = await fetch(`${baseUrl}/tracking/start`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({ projectId: SEED.projectId }),
    });
    expect(startRes.status).toBe(201);
    const started = (await startRes.json()) as SessionBody;

    const stopRes = await fetch(`${baseUrl}/tracking/stop`, {
      method: "POST",
      headers: { cookie },
    });
    expect(stopRes.status).toBe(201);

    const jobs = queue.drainMemoryJobs();
    expect(jobs.some((j) => j.trackingId === started.trackingId)).toBe(true);
  });

  it("integration_project_delete_with_active_tracking_returns_409_envelope", async () => {
    const cookie = await login();
    const queue = app.get(QueueService);

    const createRes = await fetch(`${baseUrl}/projects`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({
        name: `tmp-active-${Date.now()}`,
        employerId: SEED.employerId,
      }),
    });
    expect(createRes.status).toBeGreaterThanOrEqual(200);
    expect(createRes.status).toBeLessThan(300);
    const created = (await createRes.json()) as { id: string };

    await prisma.sheet.create({
      data: {
        status: "active",
        userId: SEED.userId,
        projectId: created.id,
        spreadsheetId: `integration-sheet-${created.id}`,
        spreadsheetUrl: `https://example.invalid/sheets/${created.id}`,
      },
    });

    const startRes = await fetch(`${baseUrl}/tracking/start`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({ projectId: created.id }),
    });
    expect(startRes.status).toBe(201);

    queue.drainMemoryDeleteJobs();
    const delRes = await fetch(`${baseUrl}/projects/${created.id}`, {
      method: "DELETE",
      headers: { cookie },
    });
    expect(delRes.status).toBe(409);
    const body: unknown = await delRes.json();
    expect(body).toMatchObject({
      statusCode: 409,
      message: expect.any(String),
    });
    expect(body).not.toHaveProperty("error");
    expect(queue.drainMemoryDeleteJobs()).toHaveLength(0);

    await fetch(`${baseUrl}/tracking/stop`, {
      method: "POST",
      headers: { cookie },
    });
    await fetch(`${baseUrl}/projects/${created.id}`, {
      method: "DELETE",
      headers: { cookie },
    });
  });

  it("integration_employer_create_and_delete_without_projects", async () => {
    const cookie = await login();
    const createRes = await fetch(`${baseUrl}/employers`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ name: `tmp-emp-${Date.now()}` }),
    });
    expect(createRes.status).toBeGreaterThanOrEqual(200);
    expect(createRes.status).toBeLessThan(300);
    const created = (await createRes.json()) as { id: string };

    const delRes = await fetch(`${baseUrl}/employers/${created.id}`, {
      method: "DELETE",
      headers: { cookie },
    });
    expect(delRes.status).toBe(204);
  });

  it("integration_employer_delete_with_projects_returns_409_envelope", async () => {
    const cookie = await login();
    const res = await fetch(`${baseUrl}/employers/${SEED.employerId}`, {
      method: "DELETE",
      headers: { cookie },
    });
    expect(res.status).toBe(409);
    const body: unknown = await res.json();
    expect(body).toMatchObject({
      statusCode: 409,
      message: expect.any(String),
    });
    expect(body).not.toHaveProperty("error");
  });

  it("integration_tracking_manual_creates_closed_session_and_enqueues_sync", async () => {
    const cookie = await login();
    const queue = app.get(QueueService);
    queue.drainMemoryJobs();

    const dayFrom = "2026-03-09T00:00:00.000Z";
    const dayTo = "2026-03-09T23:59:59.999Z";
    const startedAt = "2026-03-09T10:00:00.000Z";
    const stoppedAt = "2026-03-09T11:00:00.000Z";

    const res = await fetch(`${baseUrl}/tracking/manual`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({
        projectId: SEED.projectId,
        startedAt,
        stoppedAt,
        from: dayFrom,
        to: dayTo,
      }),
    });
    expect(res.status).toBe(201);
    const body = (await res.json()) as SessionBody;
    expect(body.status).toBe("stopped");

    const row = await prisma.tracking.findFirst({
      where: { id: body.trackingId },
      include: { intervals: true },
    });
    expect(row?.stoppedAt?.toISOString()).toBe(stoppedAt);
    expect(row?.intervals).toHaveLength(1);
    expect(row?.intervals[0]?.type).toBe("work");
    expect(row?.intervals[0]?.endedAt?.toISOString()).toBe(stoppedAt);

    const jobs = queue.drainMemoryJobs();
    expect(jobs.some((j) => j.trackingId === body.trackingId)).toBe(true);
  });

  it("integration_tracking_manual_with_active_session_returns_403", async () => {
    const cookie = await login();
    const startRes = await fetch(`${baseUrl}/tracking/start`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({ projectId: SEED.projectId }),
    });
    expect(startRes.status).toBe(201);

    const res = await fetch(`${baseUrl}/tracking/manual`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({
        projectId: SEED.projectId,
        startedAt: "2026-03-09T10:00:00.000Z",
        stoppedAt: "2026-03-09T11:00:00.000Z",
        from: "2026-03-09T00:00:00.000Z",
        to: "2026-03-09T23:59:59.999Z",
      }),
    });
    expect(res.status).toBe(403);
    const body: unknown = await res.json();
    expect(body).toMatchObject({
      statusCode: 403,
      code: "ACTIVE_SESSION_EXISTS",
    });
  });

  it("integration_tracking_manual_overlap_returns_400", async () => {
    const cookie = await login();
    const payload = {
      projectId: SEED.projectId,
      startedAt: "2026-03-09T10:00:00.000Z",
      stoppedAt: "2026-03-09T11:00:00.000Z",
      from: "2026-03-09T00:00:00.000Z",
      to: "2026-03-09T23:59:59.999Z",
    };
    const first = await fetch(`${baseUrl}/tracking/manual`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify(payload),
    });
    expect(first.status).toBe(201);

    const second = await fetch(`${baseUrl}/tracking/manual`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({
        ...payload,
        startedAt: "2026-03-09T10:30:00.000Z",
        stoppedAt: "2026-03-09T12:00:00.000Z",
      }),
    });
    expect(second.status).toBe(400);
    const body: unknown = await second.json();
    expect(body).toMatchObject({
      statusCode: 400,
      message: expect.any(String),
    });
  });

  it("integration_intervals_delete_last_enqueues_delete_row", async () => {
    const cookie = await login();
    const queue = app.get(QueueService);

    const createRes = await fetch(`${baseUrl}/tracking/manual`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({
        projectId: SEED.projectId,
        startedAt: "2026-03-09T10:00:00.000Z",
        stoppedAt: "2026-03-09T11:00:00.000Z",
        from: "2026-03-09T00:00:00.000Z",
        to: "2026-03-09T23:59:59.999Z",
      }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as SessionBody;

    const interval = await prisma.trackingInterval.findFirst({
      where: { trackingId: created.trackingId },
    });
    expect(interval).toBeTruthy();

    queue.drainMemoryDeleteRowJobs();
    const delRes = await fetch(`${baseUrl}/intervals/${interval!.id}`, {
      method: "DELETE",
      headers: { cookie },
    });
    expect(delRes.status).toBe(204);

    const tracking = await prisma.tracking.findUnique({
      where: { id: created.trackingId },
    });
    expect(tracking).toBeNull();
    expect(queue.drainMemoryDeleteRowJobs()).toEqual([
      {
        trackingId: created.trackingId,
        spreadsheetId: "mock-spreadsheet-demo",
      },
    ]);
  });

  it("integration_intervals_delete_non_last_enqueues_update_row", async () => {
    const cookie = await login();
    const queue = app.get(QueueService);

    const tracking = await prisma.tracking.create({
      data: {
        userId: SEED.userId,
        projectId: SEED.projectId,
        startedAt: new Date("2026-03-09T09:00:00.000Z"),
        stoppedAt: new Date("2026-03-09T12:00:00.000Z"),
        isSynced: true,
        intervals: {
          create: [
            {
              type: "work",
              startedAt: new Date("2026-03-09T09:00:00.000Z"),
              endedAt: new Date("2026-03-09T10:00:00.000Z"),
            },
            {
              type: "work",
              startedAt: new Date("2026-03-09T11:00:00.000Z"),
              endedAt: new Date("2026-03-09T12:00:00.000Z"),
            },
          ],
        },
      },
      include: { intervals: { orderBy: { startedAt: "asc" } } },
    });
    const firstId = tracking.intervals[0]!.id;
    const second = tracking.intervals[1]!;

    queue.drainMemoryUpdateRowJobs();
    const delRes = await fetch(`${baseUrl}/intervals/${firstId}`, {
      method: "DELETE",
      headers: { cookie },
    });
    expect(delRes.status).toBe(204);

    const updated = await prisma.tracking.findUnique({
      where: { id: tracking.id },
      include: { intervals: true },
    });
    expect(updated).toBeTruthy();
    expect(updated?.intervals).toHaveLength(1);
    expect(updated?.intervals[0]?.id).toBe(second.id);
    expect(updated?.startedAt.toISOString()).toBe(
      second.startedAt.toISOString(),
    );
    expect(updated?.stoppedAt?.toISOString()).toBe(
      second.endedAt!.toISOString(),
    );
    expect(updated?.isSynced).toBe(false);
    expect(queue.drainMemoryUpdateRowJobs()).toEqual([
      { trackingId: tracking.id },
    ]);
  });

  it("integration_intervals_delete_open_returns_400", async () => {
    const cookie = await login();
    const startRes = await fetch(`${baseUrl}/tracking/start`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify({ projectId: SEED.projectId }),
    });
    expect(startRes.status).toBe(201);
    const started = (await startRes.json()) as SessionBody;

    const open = await prisma.trackingInterval.findFirst({
      where: { trackingId: started.trackingId, endedAt: null },
    });
    expect(open).toBeTruthy();

    const delRes = await fetch(`${baseUrl}/intervals/${open!.id}`, {
      method: "DELETE",
      headers: { cookie },
    });
    expect(delRes.status).toBe(400);
    const body: unknown = await delRes.json();
    expect(body).toMatchObject({
      statusCode: 400,
      message: expect.any(String),
    });

    const stillOpen = await prisma.trackingInterval.findUnique({
      where: { id: open!.id },
    });
    expect(stillOpen?.endedAt).toBeNull();
    const tracking = await prisma.tracking.findUnique({
      where: { id: started.trackingId },
    });
    expect(tracking?.stoppedAt).toBeNull();
  });
});
