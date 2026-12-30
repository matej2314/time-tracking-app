import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  forwardRef,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtSigner, JwtVerifier, PasswordHasher } from "@nestjs/authentication";
import { Prisma } from "@prisma/client";
import { asUserId, type UserId } from "@time-tracking/shared";
import type { Response } from "express";
import { ApiKeysService } from "../api-keys/api-keys.service";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthUser } from "./auth-user";
import {
  ACCESS_COOKIE,
  AUTH_COOKIE_PATH,
  JWT_ACCESS_TTL,
  JWT_REFRESH_TTL,
  REFRESH_COOKIE,
} from "./auth.constants";

@Injectable()
export class AuthService {
  private readonly hasher = new PasswordHasher({ logN: 14 });
  private readonly accessSigner: JwtSigner;
  private readonly refreshSigner: JwtSigner;
  private readonly accessVerifier: JwtVerifier;
  private readonly refreshVerifier: JwtVerifier;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => ApiKeysService))
    private readonly apiKeys: ApiKeysService,
    private readonly config: ConfigService,
  ) {
    const key = this.requireJwtSecret();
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

    // Po hashowaniu, żeby czas odpowiedzi nie zdradzał adresu admina.
    if (this.isAdmin(email)) {
      throw new ConflictException("User already registered");
    }

    try {
      const user = await this.prisma.user.create({
        data: { login: email, passwordHash },
      });
      return { id: asUserId(user.id), login: user.login };
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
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
    if (!bearerToken) {
      return null;
    }
    const userId = await this.apiKeys.userIdFromBearerPlaintext(bearerToken);
    if (!userId) {
      return null;
    }
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return null;
    }
    return { id: asUserId(user.id), login: user.login };
  }

  hashPassword(password: string): Promise<string> {
    return this.hasher.hash(password);
  }

  /** Sesja UI (login hasłem, refresh, Google callback) — te same flagi cookies. */
  establishSession(res: Response, userId: string): void {
    this.setAuthCookies(res, userId);
  }

  async findUserCredentialFlag(userId: UserId): Promise<boolean> {
    const row = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { googleRefreshToken: true },
    });
    return row?.googleRefreshToken != null && row.googleRefreshToken !== "";
  }

  /** Porównanie dokładne (wielkość liter ma znaczenie); brak lub pusta zmienna → nikt. */
  isAdmin(login: string): boolean {
    const admin = this.config.get<string>("ADMIN_EMAIL_ADDRESS");
    return Boolean(admin) && login === admin;
  }

  private requireJwtSecret(): string {
    const secret = this.config.get<string>("JWT_SECRET");
    if (!secret || secret.length < 32) {
      throw new Error("JWT_SECRET is not set or is less than 32 characters");
    }
    return secret;
  }

  private setAuthCookies(res: Response, userId: string): void {
    const access = this.accessSigner.sign({ sub: userId, typ: "access" });
    const refresh = this.refreshSigner.sign({ sub: userId, typ: "refresh" });
    const secure = this.config.get<string>("COOKIE_SECURE") === "true";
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
