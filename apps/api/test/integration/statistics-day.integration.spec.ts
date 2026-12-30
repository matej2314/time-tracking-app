import { ValidationPipe, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import type { DayStatistics } from "@time-tracking/shared";
import { AppModule } from "../../src/app.module";
import { HttpEnvelopeFilter } from "../../src/common/http-exception.filter";
import { PrismaService } from "../../src/prisma/prisma.service";

const PASSWORD = "RegPassword1!";
const EMAIL = "day-cut@example.com";

describe("GET /statistics/day — day boundaries", () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaService;
  const previousEnv = process.env.NODE_ENV;

  const deleteOwnUser = () =>
    prisma.user.deleteMany({ where: { login: EMAIL } });

  const post = (path: string, body: unknown) =>
    fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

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
    if (prisma) await deleteOwnUser();
    if (app) await app.close();
  });

  it("counts only the part of each interval inside the day", async () => {
    process.env.NODE_ENV = "production";
    await deleteOwnUser();
    const reg = await post("/auth/register", {
      email: EMAIL,
      password: PASSWORD,
    });
    expect(reg.status).toBe(201);
    const login = await post("/auth/login", {
      login: EMAIL,
      password: PASSWORD,
    });
    const cookie = login.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");

    const user = await prisma.user.findUniqueOrThrow({
      where: { login: EMAIL },
    });
    const project = await prisma.project.create({
      data: { name: "Night", userId: user.id },
    });
    const add = (type: "work" | "pause", from: string, to: string) => {
      const startedAt = new Date(`${from}:00.000Z`);
      const endedAt = new Date(`${to}:00.000Z`);
      return prisma.tracking.create({
        data: {
          userId: user.id,
          projectId: project.id,
          startedAt,
          stoppedAt: endedAt,
          intervals: { create: { type, startedAt, endedAt } },
        },
      });
    };
    await add("work", "2026-01-10T23:00", "2026-01-11T01:00");
    await add("pause", "2026-01-12T23:00", "2026-01-13T01:00");
    await add("work", "2026-01-20T12:00", "2026-01-22T12:00");
    await add("work", "2026-01-25T10:00", "2026-01-25T11:00");

    const totals = async (ymd: string) => {
      const qs = new URLSearchParams({
        from: `${ymd}T00:00:00.000Z`,
        to: `${ymd}T23:59:59.999Z`,
      });
      const res = await fetch(`${baseUrl}/statistics/day?${qs.toString()}`, {
        headers: { cookie },
      });
      expect(res.status).toBe(200);
      const body = (await res.json()) as DayStatistics;
      return [body.workDurationMs, body.pauseDurationMs];
    };

    const hour = 3_600_000;
    expect(await totals("2026-01-10")).toEqual([hour, 0]);
    expect(await totals("2026-01-11")).toEqual([hour, 0]);
    expect(await totals("2026-01-12")).toEqual([0, hour]);
    expect(await totals("2026-01-13")).toEqual([0, hour]);
    expect(await totals("2026-01-21")).toEqual([24 * hour, 0]);
    expect(await totals("2026-01-25")).toEqual([hour, 0]);
  });
});
