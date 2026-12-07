import { jest } from "@jest/globals";
import { ValidationPipe, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { OAuth2Client } from "google-auth-library";
import { SEED } from "@time-tracking/db";
import {
  decryptGoogleRefreshToken,
  encryptGoogleRefreshToken,
} from "@time-tracking/shared/crypto";
import cookieParser from "cookie-parser";
import { AppModule } from "../../src/app.module";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "../../src/auth/auth.constants";
import { GOOGLE_LOGIN_OAUTH_STATE_COOKIE } from "../../src/auth/google-login.constants";
import { signGoogleLoginOAuthState } from "../../src/auth/google-login-oauth-state";
import { HttpEnvelopeFilter } from "../../src/common/http-exception.filter";
import { PrismaService } from "../../src/prisma/prisma.service";

const ENC_KEY = Buffer.alloc(32, 7).toString("base64");
const PLAIN_REFRESH = "must-not-appear-in-cookies";
const GOOGLE_EMAIL = "google.integration@example.com";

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

function cookieValue(jar: string, name: string): string | undefined {
  const part = jar.split("; ").find((entry) => entry.startsWith(`${name}=`));
  return part?.slice(name.length + 1);
}

function restoreEnv(key: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key];
  } else {
    process.env[key] = value;
  }
}

describe("auth google login", () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaService;
  const previous = {
    nodeEnv: process.env.NODE_ENV,
    enc: process.env.GOOGLE_TOKEN_ENCRYPTION_KEY,
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    redirect: process.env.GOOGLE_LOGIN_REDIRECT_URI,
  };

  beforeAll(async () => {
    process.env.GOOGLE_TOKEN_ENCRYPTION_KEY = ENC_KEY;
    process.env.GOOGLE_CLIENT_ID = "integration-google-client-id";
    process.env.GOOGLE_CLIENT_SECRET = "integration-google-client-secret";
    process.env.GOOGLE_LOGIN_REDIRECT_URI =
      "http://127.0.0.1/api/auth/google/callback";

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
    restoreEnv("NODE_ENV", previous.nodeEnv);
    restoreEnv("GOOGLE_TOKEN_ENCRYPTION_KEY", previous.enc);
    restoreEnv("GOOGLE_CLIENT_ID", previous.clientId);
    restoreEnv("GOOGLE_CLIENT_SECRET", previous.clientSecret);
    restoreEnv("GOOGLE_LOGIN_REDIRECT_URI", previous.redirect);
    if (prisma) {
      await prisma.user.deleteMany({ where: { login: GOOGLE_EMAIL } });
    }
    if (app) {
      await app.close();
    }
  });

  it("google_login_unavailable_outside_production", async () => {
    process.env.NODE_ENV = "development";
    const res = await fetch(`${baseUrl}/auth/google`, { redirect: "manual" });
    expect(res.status).toBe(404);
  });

  it("production_google_callback_sets_session_cookies_without_sheets_plaintext", async () => {
    process.env.NODE_ENV = "production";
    process.env.GOOGLE_TOKEN_ENCRYPTION_KEY = ENC_KEY;
    process.env.GOOGLE_CLIENT_ID = "integration-google-client-id";
    process.env.GOOGLE_CLIENT_SECRET = "integration-google-client-secret";
    process.env.GOOGLE_LOGIN_REDIRECT_URI =
      "http://127.0.0.1/api/auth/google/callback";

    await prisma.user.deleteMany({ where: { login: GOOGLE_EMAIL } });

    const state = signGoogleLoginOAuthState();
    const getToken = jest
      .spyOn(OAuth2Client.prototype, "getToken")
      .mockResolvedValue({
        tokens: { id_token: "id-token", refresh_token: PLAIN_REFRESH },
        res: null,
      } as never);
    const verifyIdToken = jest
      .spyOn(OAuth2Client.prototype, "verifyIdToken")
      .mockResolvedValue({
        getPayload: () => ({
          email: GOOGLE_EMAIL,
          email_verified: true,
        }),
      } as never);

    try {
      const res = await fetch(
        `${baseUrl}/auth/google/callback?code=auth-code&state=${encodeURIComponent(state)}`,
        {
          headers: {
            cookie: `${GOOGLE_LOGIN_OAUTH_STATE_COOKIE}=${state}`,
          },
          redirect: "manual",
        },
      );
      expect(res.status).toBe(200);

      const jar = cookieJarFromResponse(res);
      expect(hasCookie(jar, ACCESS_COOKIE)).toBe(true);
      expect(hasCookie(jar, REFRESH_COOKIE)).toBe(true);
      expect(jar.includes(PLAIN_REFRESH)).toBe(false);

      const access = cookieValue(jar, ACCESS_COOKIE);
      const refresh = cookieValue(jar, REFRESH_COOKIE);
      expect(access).toBeTruthy();
      expect(refresh).toBeTruthy();
      expect(access).not.toBe(PLAIN_REFRESH);
      expect(refresh).not.toBe(PLAIN_REFRESH);

      const body = (await res.json()) as { user: { login: string } };
      expect(body.user.login).toBe(GOOGLE_EMAIL);

      const row = await prisma.user.findUnique({
        where: { login: GOOGLE_EMAIL },
      });
      expect(row).toBeTruthy();
      expect(row!.passwordHash).toBeNull();
      expect(row!.googleRefreshToken).toBeTruthy();
      expect(row!.googleRefreshToken).not.toBe(PLAIN_REFRESH);
      expect(
        decryptGoogleRefreshToken(row!.googleRefreshToken as string, ENC_KEY),
      ).toBe(PLAIN_REFRESH);
      // Seed / unrelated users must remain intact.
      expect(
        await prisma.user.findUnique({ where: { id: SEED.userId } }),
      ).toBeTruthy();
    } finally {
      getToken.mockRestore();
      verifyIdToken.mockRestore();
    }
  });

  it("production_google_callback_keeps_existing_sot_without_new_refresh", async () => {
    process.env.NODE_ENV = "production";
    const existingCipher = encryptGoogleRefreshToken("already-linked", ENC_KEY);
    await prisma.user.upsert({
      where: { login: GOOGLE_EMAIL },
      create: {
        login: GOOGLE_EMAIL,
        passwordHash: null,
        googleRefreshToken: existingCipher,
      },
      update: {
        passwordHash: null,
        googleRefreshToken: existingCipher,
      },
    });

    const state = signGoogleLoginOAuthState();
    const getToken = jest
      .spyOn(OAuth2Client.prototype, "getToken")
      .mockResolvedValue({
        tokens: { id_token: "id-token" },
        res: null,
      } as never);
    const verifyIdToken = jest
      .spyOn(OAuth2Client.prototype, "verifyIdToken")
      .mockResolvedValue({
        getPayload: () => ({
          email: GOOGLE_EMAIL,
          email_verified: true,
        }),
      } as never);

    try {
      const res = await fetch(
        `${baseUrl}/auth/google/callback?code=auth-code&state=${encodeURIComponent(state)}`,
        {
          headers: {
            cookie: `${GOOGLE_LOGIN_OAUTH_STATE_COOKIE}=${state}`,
          },
          redirect: "manual",
        },
      );
      expect(res.status).toBe(200);
      const jar = cookieJarFromResponse(res);
      expect(hasCookie(jar, ACCESS_COOKIE)).toBe(true);
      expect(jar.includes("already-linked")).toBe(false);

      const row = await prisma.user.findUnique({
        where: { login: GOOGLE_EMAIL },
      });
      expect(row!.googleRefreshToken).toBe(existingCipher);
    } finally {
      getToken.mockRestore();
      verifyIdToken.mockRestore();
    }
  });
});
