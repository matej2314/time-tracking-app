import { ValidationPipe, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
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
    if (single) setCookies.push(single);
  }
  return setCookies
    .map((c) => c.split(";")[0]?.trim())
    .filter((c): c is string => Boolean(c))
    .join("; ");
}

describe("GET /statistics/stats", () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaService;
  const previousEnv = process.env.NODE_ENV;

  /** Tylko własne konta: inne suity korzystają z użytkownika z seeda. */
  async function deleteOwnUsers(): Promise<void> {
    const user = {
      login: {
        in: [
          "stats-view-a@example.com",
          "stats-view-b@example.com",
          "stats-settlement-a@example.com",
        ],
      },
    };
    // Kolejność: Task → Project ma `Restrict`, a aktywny Sheet nie może zostać bez projektu.
    await prisma.tracking.deleteMany({ where: { user } });
    await prisma.task.deleteMany({ where: { project: { user } } });
    await prisma.sheet.deleteMany({ where: { user } });
    await prisma.project.deleteMany({ where: { user } });
    await prisma.user.deleteMany({ where: user });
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
    if (prisma) await deleteOwnUsers();
    if (app) await app.close();
  });

  async function registerAndLogin(email: string): Promise<string> {
    const reg = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password: REGISTER_OK }),
    });
    expect(reg.status).toBe(201);
    const login = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ login: email, password: REGISTER_OK }),
    });
    const jar = cookieJarFromResponse(login);
    expect(jar.includes(`${ACCESS_COOKIE}=`)).toBe(true);
    return jar;
  }

  it("covers happy path, 401, isolation, open interval, filter, noTask", async () => {
    process.env.NODE_ENV = "production";
    await deleteOwnUsers();

    const jarA = await registerAndLogin("stats-view-a@example.com");
    const jarB = await registerAndLogin("stats-view-b@example.com");

    const empRes = await fetch(`${baseUrl}/employers`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: jarA },
      body: JSON.stringify({ name: "Stats Emp" }),
    });
    expect(empRes.status).toBe(201);
    const emp = (await empRes.json()) as { id: string };

    const projRes = await fetch(`${baseUrl}/projects`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: jarA },
      body: JSON.stringify({
        name: "Stats Proj",
        employerId: emp.id,
        tasks: [{ taskName: "Alpha task" }],
      }),
    });
    expect(projRes.status).toBeGreaterThanOrEqual(200);
    expect(projRes.status).toBeLessThan(300);
    const proj = (await projRes.json()) as {
      id: string;
      tasks: Array<{ taskId: string }>;
    };

    const userA = await prisma.user.findUniqueOrThrow({
      where: { login: "stats-view-a@example.com" },
    });
    const taskId = proj.tasks[0]?.taskId;
    expect(taskId).toBeDefined();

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
            taskId,
          },
        },
      },
    });

    await prisma.tracking.create({
      data: {
        userId: userA.id,
        projectId: proj.id,
        startedAt: new Date("2026-03-08T11:00:00.000Z"),
        stoppedAt: new Date("2026-03-08T11:15:00.000Z"),
        intervals: {
          create: {
            type: "pause",
            startedAt: new Date("2026-03-08T11:00:00.000Z"),
            endedAt: new Date("2026-03-08T11:15:00.000Z"),
            taskId,
          },
        },
      },
    });

    await prisma.tracking.create({
      data: {
        userId: userA.id,
        projectId: proj.id,
        startedAt: new Date("2026-03-08T12:00:00.000Z"),
        stoppedAt: null,
        intervals: {
          create: {
            type: "work",
            startedAt: new Date("2026-03-08T12:00:00.000Z"),
            endedAt: null,
          },
        },
      },
    });

    const anon = await fetch(`${baseUrl}/statistics/stats`);
    expect(anon.status).toBe(401);

    const asB = await fetch(`${baseUrl}/statistics/stats`, {
      headers: { cookie: jarB },
    });
    expect(asB.status).toBe(200);
    const bodyB = (await asB.json()) as { kpi: { workDurationMs: number } };
    expect(bodyB.kpi.workDurationMs).toBe(0);

    const asA = await fetch(`${baseUrl}/statistics/stats`, {
      headers: { cookie: jarA },
    });
    expect(asA.status).toBe(200);
    const bodyA = (await asA.json()) as {
      kpi: {
        workDurationMs: number;
        medianWorkSegmentMs: number | null;
        workDayCount: number;
      };
      forWhom: { daily: { clientsWorkDurationMs: number }[] };
      settlement: { noSheetSessionCount: number };
      comparison: unknown;
      tables?: unknown;
      rankings?: unknown;
      general: {
        employerProjectCounts: { projectCount: number; key: string }[];
        days: string[];
        employerHours: { points: { workDurationMs: number }[] }[];
        projectHours: { key: string }[];
      };
      heatmap: unknown;
      calendar: unknown;
      dayHours: {
        ymd: string;
        hours: {
          hour: number;
          workDurationMs: number;
          pauseDurationMs: number;
        }[];
      }[];
    };
    expect(bodyA.tables).toBeUndefined();
    expect(bodyA.rankings).toBeUndefined();
    expect(bodyA.kpi.workDurationMs).toBe(3_600_000);
    expect(
      Object.prototype.hasOwnProperty.call(bodyA.kpi, "clientsWorkDurationMs"),
    ).toBe(false);
    expect(bodyA.forWhom.daily[0]?.clientsWorkDurationMs).toBe(3_600_000);
    expect(typeof bodyA.kpi.medianWorkSegmentMs).toBe("number");
    expect(bodyA.kpi.workDayCount).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(bodyA.forWhom.daily)).toBe(true);
    expect(bodyA.settlement.noSheetSessionCount).toBeGreaterThanOrEqual(1);
    expect(bodyA.comparison).toBeNull();
    expect(Array.isArray(bodyA.general.employerProjectCounts)).toBe(true);
    expect(bodyA.general.employerProjectCounts.length).toBeGreaterThanOrEqual(
      1,
    );
    expect(bodyA.general.days.length).toBeGreaterThanOrEqual(1);
    expect(bodyA.general.employerHours.length).toBeGreaterThanOrEqual(1);
    expect(bodyA.general.projectHours.length).toBeGreaterThanOrEqual(1);
    const lastEmp =
      bodyA.general.employerHours[0]?.points.at(-1)?.workDurationMs ?? 0;
    expect(lastEmp).toBeGreaterThanOrEqual(3_600_000);
    expect(Array.isArray(bodyA.heatmap)).toBe(true);
    expect(Array.isArray(bodyA.calendar)).toBe(true);
    expect(Array.isArray(bodyA.dayHours)).toBe(true);
    expect(bodyA.dayHours.length).toBeGreaterThanOrEqual(1);
    const hours0 = bodyA.dayHours[0]?.hours ?? [];
    expect(hours0).toHaveLength(24);
    expect(hours0.map((c) => c.hour)).toEqual(
      Array.from({ length: 24 }, (_, hour) => hour),
    );
    expect(hours0.some((c) => c.workDurationMs > 0)).toBe(true);
    expect(hours0.some((c) => c.pauseDurationMs > 0)).toBe(true);

    const ranged = await fetch(
      `${baseUrl}/statistics/stats?from=${encodeURIComponent("2026-03-08T00:00:00.000Z")}&to=${encodeURIComponent("2026-03-08T23:59:59.999Z")}`,
      { headers: { cookie: jarA } },
    );
    expect(ranged.status).toBe(200);
    const bodyR = (await ranged.json()) as {
      comparison: unknown;
      general: unknown;
    };
    expect(bodyR.comparison).not.toBeNull();
    expect(typeof bodyR.comparison).toBe("object");
    expect(bodyR.general).toEqual(bodyA.general);

    const filtered = await fetch(
      `${baseUrl}/statistics/stats?projectId=${proj.id}`,
      { headers: { cookie: jarA } },
    );
    expect(filtered.status).toBe(200);
    const bodyF = (await filtered.json()) as {
      kpi: { workDurationMs: number };
      general: unknown;
      dayHours: unknown;
    };
    expect(bodyF.kpi.workDurationMs).toBe(3_600_000);
    expect(bodyF.general).toEqual(bodyA.general);
    expect(Array.isArray(bodyF.dayHours)).toBe(true);

    const other = await fetch(
      `${baseUrl}/statistics/stats?projectId=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa`,
      { headers: { cookie: jarA } },
    );
    expect(other.status).toBe(200);
    const bodyO = (await other.json()) as {
      kpi: { workDurationMs: number };
      general: unknown;
      dayHours: {
        hours: { workDurationMs: number; pauseDurationMs: number }[];
      }[];
    };
    expect(bodyO.kpi.workDurationMs).toBe(0);
    expect(bodyO.general).toEqual(bodyA.general);
    expect(
      bodyO.dayHours.length === 0 ||
        bodyO.dayHours.every((day) =>
          day.hours.every(
            (cell) => cell.workDurationMs === 0 && cell.pauseDurationMs === 0,
          ),
        ),
    ).toBe(true);

    const noTask = await fetch(`${baseUrl}/statistics/stats?noTask=true`, {
      headers: { cookie: jarA },
    });
    expect(noTask.status).toBe(200);
    const bodyN = (await noTask.json()) as { kpi: { workDurationMs: number } };
    expect(bodyN.kpi.workDurationMs).toBe(0);

    await prisma.trackingInterval.deleteMany({
      where: { tracking: { userId: userA.id } },
    });
    await prisma.tracking.deleteMany({ where: { userId: userA.id } });

    await prisma.tracking.create({
      data: {
        userId: userA.id,
        projectId: proj.id,
        startedAt: new Date("2026-03-08T09:00:00.000Z"),
        stoppedAt: new Date("2026-03-08T11:00:00.000Z"),
        intervals: {
          create: {
            type: "work",
            startedAt: new Date("2026-03-08T09:00:00.000Z"),
            endedAt: new Date("2026-03-08T11:00:00.000Z"),
            taskId,
          },
        },
      },
    });
    const clipped = await fetch(
      `${baseUrl}/statistics/stats?from=${encodeURIComponent("2026-03-08T10:00:00.000Z")}&to=${encodeURIComponent("2026-03-08T12:00:00.000Z")}`,
      { headers: { cookie: jarA } },
    );
    expect(clipped.status).toBe(200);
    const bodyC = (await clipped.json()) as { kpi: { workDurationMs: number } };
    expect(bodyC.kpi.workDurationMs).toBe(3_600_000);

    await prisma.tracking.create({
      data: {
        userId: userA.id,
        projectId: proj.id,
        startedAt: new Date("2026-03-29T21:30:00.000Z"),
        stoppedAt: new Date("2026-03-29T23:30:00.000Z"),
        intervals: {
          create: {
            type: "work",
            startedAt: new Date("2026-03-29T21:30:00.000Z"),
            endedAt: new Date("2026-03-29T23:30:00.000Z"),
            taskId,
          },
        },
      },
    });
    const midnight = await fetch(
      `${baseUrl}/statistics/stats?from=${encodeURIComponent("2026-03-29T00:00:00.000Z")}&to=${encodeURIComponent("2026-03-30T23:59:59.999Z")}`,
      { headers: { cookie: jarA } },
    );
    expect(midnight.status).toBe(200);
    const bodyM = (await midnight.json()) as {
      kpi: { workDayCount: number };
      heatmap: Array<{ hour: number }>;
      dayHours: { ymd: string }[];
    };
    expect(bodyM.kpi.workDayCount).toBe(2);
    expect(new Set(bodyM.heatmap.map((c) => c.hour)).size).toBeGreaterThan(1);
    expect(bodyM.dayHours.map((d) => d.ymd)).toEqual([
      "2026-03-29",
      "2026-03-30",
    ]);

    const dayQs = new URLSearchParams({
      from: "2026-03-08T00:00:00.000Z",
      to: "2026-03-08T23:59:59.999Z",
    });
    const day = await fetch(`${baseUrl}/statistics/day?${dayQs.toString()}`, {
      headers: { cookie: jarA },
    });
    expect(day.status).toBe(200);
    const dayBody = (await day.json()) as {
      workDurationMs: number;
      projects: unknown[];
    };
    expect(typeof dayBody.workDurationMs).toBe("number");
    expect(Array.isArray(dayBody.projects)).toBe(true);

    const summary = await fetch(`${baseUrl}/statistics/summary`, {
      headers: { cookie: jarA },
    });
    expect(summary.status).toBe(200);
    const summaryBody = (await summary.json()) as {
      workDurationMs: number;
      projects: unknown[];
    };
    expect(typeof summaryBody.workDurationMs).toBe("number");
    expect(Array.isArray(summaryBody.projects)).toBe(true);
  });

  it("counts settlement synced and pending when the project has a sheet", async () => {
    process.env.NODE_ENV = "production";
    await deleteOwnUsers();

    const jarA = await registerAndLogin("stats-settlement-a@example.com");
    const empRes = await fetch(`${baseUrl}/employers`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: jarA },
      body: JSON.stringify({ name: "Settle Emp" }),
    });
    expect(empRes.status).toBe(201);
    const emp = (await empRes.json()) as { id: string };

    const projRes = await fetch(`${baseUrl}/projects`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: jarA },
      body: JSON.stringify({
        name: "Settle Proj",
        employerId: emp.id,
      }),
    });
    expect(projRes.status).toBeGreaterThanOrEqual(200);
    expect(projRes.status).toBeLessThan(300);
    const proj = (await projRes.json()) as { id: string };

    const userA = await prisma.user.findUniqueOrThrow({
      where: { login: "stats-settlement-a@example.com" },
    });
    await prisma.sheet.create({
      data: {
        userId: userA.id,
        projectId: proj.id,
        spreadsheetId: "stats-settlement-sheet",
        spreadsheetUrl: "https://example.com/stats-settlement-sheet",
      },
    });

    await prisma.tracking.create({
      data: {
        userId: userA.id,
        projectId: proj.id,
        startedAt: new Date("2026-03-08T10:00:00.000Z"),
        stoppedAt: new Date("2026-03-08T11:00:00.000Z"),
        isSynced: true,
        intervals: {
          create: {
            type: "work",
            startedAt: new Date("2026-03-08T10:00:00.000Z"),
            endedAt: new Date("2026-03-08T11:00:00.000Z"),
          },
        },
      },
    });
    await prisma.tracking.create({
      data: {
        userId: userA.id,
        projectId: proj.id,
        startedAt: new Date("2026-03-08T12:00:00.000Z"),
        stoppedAt: new Date("2026-03-08T12:30:00.000Z"),
        isSynced: false,
        intervals: {
          create: {
            type: "work",
            startedAt: new Date("2026-03-08T12:00:00.000Z"),
            endedAt: new Date("2026-03-08T12:30:00.000Z"),
          },
        },
      },
    });

    const asA = await fetch(`${baseUrl}/statistics/stats`, {
      headers: { cookie: jarA },
    });
    expect(asA.status).toBe(200);
    const bodyA = (await asA.json()) as {
      settlement: {
        syncedSessionCount: number;
        pendingSessionCount: number;
        noSheetSessionCount: number;
      };
    };
    expect(bodyA.settlement.syncedSessionCount).toBe(1);
    expect(bodyA.settlement.pendingSessionCount).toBe(1);
    expect(bodyA.settlement.noSheetSessionCount).toBe(0);
  });
});
