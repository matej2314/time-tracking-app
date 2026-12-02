import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtSigner, JwtVerifier, PasswordHasher } from "@nestjs/authentication";
import { Prisma } from "@prisma/client";
import { asUserId } from "@time-tracking/shared";
import { timingSafeEqual } from "node:crypto";
import type { Response } from "express";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthUser } from "./auth-user";
import {
  ACCESS_COOKIE,
  AUTH_COOKIE_PATH,
  JWT_ACCESS_TTL,
  JWT_REFRESH_TTL,
  REFRESH_COOKIE,
} from "./auth.constants";

function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    // PoC default — override in compose / .env
    return "dev-only-jwt-secret-min-32-chars!!";
  }
  return secret;
}

function apiAccessKeyMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

@Injectable()
export class AuthService {
  private readonly hasher = new PasswordHasher({ logN: 14 });
  private readonly accessSigner: JwtSigner;
  private readonly refreshSigner: JwtSigner;
  private readonly accessVerifier: JwtVerifier;
  private readonly refreshVerifier: JwtVerifier;

  constructor(private readonly prisma: PrismaService) {
    const key = jwtSecret();
    const common = {
      key,
      issuer: "time-tracking-api",
      audience: "time-tracking-web",
      allowShortSecret: true as const,
    };
    this.accessSigner = new JwtSigner({ ...common, ttl: JWT_ACCESS_TTL });
    this.refreshSigner = new JwtSigner({ ...common, ttl: JWT_REFRESH_TTL });
    this.accessVerifier = new JwtVerifier({ ...common });
    this.refreshVerifier = new JwtVerifier({ ...common });
  }

  async register(email: string, password: string): Promise<AuthUser> {
    if (process.env.NODE_ENV !== "production") {
      throw new NotFoundException();
    }

    const passwordHash = await this.hasher.hash(password);

    try {
      const user = await this.prisma.$transaction(
        async (tx) => {
          const existing = await tx.user.count();
          if (existing > 0) {
            throw new ConflictException("User already registered");
          }
          return tx.user.create({
            data: { login: email, passwordHash },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

      return { id: asUserId(user.id), login: user.login };
    } catch (err) {
      if (err instanceof ConflictException) {
        throw err;
      }
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        (err.code === "P2034" || err.code === "P2002")
      ) {
        throw new ConflictException("User already registered");
      }
      throw err;
    }
  }

  async login(
    login: string,
    password: string,
    res: Response,
  ): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({ where: { login } });
    const valid = await this.hasher.verify(password, user?.passwordHash);
    if (!valid || !user) {
      throw new UnauthorizedException("Invalid credentials");
    }
    this.setAuthCookies(res, user.id);
    return { id: asUserId(user.id), login: user.login };
  }

  async refresh(
    refreshToken: string | undefined,
    res: Response,
  ): Promise<AuthUser> {
    if (!refreshToken) {
      throw new UnauthorizedException("Missing refresh token");
    }
    let claims: { sub?: string; typ?: string };
    try {
      claims = await this.refreshVerifier.verify(refreshToken);
    } catch {
      throw new UnauthorizedException("Invalid refresh token");
    }
    if (claims.typ !== "refresh" || !claims.sub) {
      throw new UnauthorizedException("Invalid refresh token");
    }
    const user = await this.prisma.user.findUnique({
      where: { id: claims.sub },
    });
    if (!user) {
      throw new UnauthorizedException("Invalid refresh token");
    }
    this.setAuthCookies(res, user.id);
    return { id: asUserId(user.id), login: user.login };
  }

  logout(res: Response): void {
    this.clearAuthCookies(res);
  }

  async userFromAccessToken(
    token: string | undefined,
  ): Promise<AuthUser | null> {
    if (!token) {
      return null;
    }
    try {
      const claims = await this.accessVerifier.verify(token);
      if (claims.typ !== "access" || !claims.sub) {
        return null;
      }
      const user = await this.prisma.user.findUnique({
        where: { id: claims.sub },
      });
      if (!user) {
        return null;
      }
      return { id: asUserId(user.id), login: user.login };
    } catch {
      return null;
    }
  }

  async userFromApiAccessKey(
    bearerToken: string | undefined,
  ): Promise<AuthUser | null> {
    const expected = process.env.API_ACCESS_KEY;
    if (!bearerToken || !expected) {
      return null;
    }
    if (!apiAccessKeyMatches(bearerToken, expected)) {
      return null;
    }
    // Single-tenant: poprawny klucz → kontekst pierwszego użytkownika w DB
    const user = await this.prisma.user.findFirst({
      orderBy: { createdAt: "asc" },
    });
    if (!user) {
      return null;
    }
    return { id: asUserId(user.id), login: user.login };
  }

  /** Exposed for seed / tests. */
  hashPassword(password: string): Promise<string> {
    return this.hasher.hash(password);
  }

  private setAuthCookies(res: Response, userId: string): void {
    const access = this.accessSigner.sign({ sub: userId, typ: "access" });
    const refresh = this.refreshSigner.sign({ sub: userId, typ: "refresh" });
    const secure = process.env.COOKIE_SECURE === "true";
    const base = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure,
      path: AUTH_COOKIE_PATH,
    };
    res.cookie(ACCESS_COOKIE, access, { ...base, maxAge: 15 * 60 * 1000 });
    res.cookie(REFRESH_COOKIE, refresh, {
      ...base,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  private clearAuthCookies(res: Response): void {
    const base = { path: AUTH_COOKIE_PATH };
    res.clearCookie(ACCESS_COOKIE, base);
    res.clearCookie(REFRESH_COOKIE, base);
  }
}
