import { ValidationPipe, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { SEED } from "@time-tracking/db";
import cookieParser from "cookie-parser";
import { AppModule } from "../../src/app.module";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
} from "../../src/auth/auth.constants";
import { HttpEnvelopeFilter } from "../../src/common/http-exception.filter";
import { PrismaService } from "../../src/prisma/prisma.service";

// Env (INTEGRATION_DB_URL → DATABASE_URL, JWT_SECRET) is set in setup-env.cjs
// before this file imports AppModule (ConfigModule.forRoot validates at import).

type SessionBody = {
  status: "running" | "paused" | "stopped";
  trackingId: string;
  projectId: string;
};

function cookieJarFromResponse(res: Response): string {
  const headers = res.headers as Headers & { getSetCookie?: () => string[] };
  const setCookies: string[] =
    typeof headers.getSetCookie === "function" ? [...headers.getSetCookie()] : [];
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
});
