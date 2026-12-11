import {
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { OAuth2Client } from "google-auth-library";
import { Prisma } from "@prisma/client";
import {
  ENV_GOOGLE_TOKEN_ENCRYPTION_KEY,
  encryptGoogleRefreshToken,
} from "@time-tracking/shared/crypto";
import { asUserId } from "@time-tracking/shared";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthUser } from "./auth-user";
import {
  ENV_GOOGLE_LOGIN_REDIRECT_URI,
  GOOGLE_LOGIN_CODE,
  GOOGLE_LOGIN_SCOPES,
} from "./google-login.constants";
import {
  signGoogleLoginOAuthState,
  verifyGoogleLoginOAuthState,
} from "./google-login-oauth-state";
import {
  ENV_GOOGLE_CLIENT_ID,
  ENV_GOOGLE_CLIENT_SECRET,
} from "../integrations/sheets/sheets-oauth.constants";

const ENCRYPTION_KEY_BYTES = 32;

export type GoogleLoginStart = {
  authUrl: string;
  state: string;
};

export type GoogleLoginCompleteResult = {
  user: AuthUser;
};

@Injectable()
export class GoogleLoginService {
  private readonly logger = new Logger(GoogleLoginService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  requireProduction(): void {
    if (process.env.NODE_ENV !== "production") {
      throw new NotFoundException();
    }
  }

  createStart(): GoogleLoginStart {
    this.requireProduction();
    this.requireEncryptionKey();
    const client = this.requireOAuthClient();
    const state = signGoogleLoginOAuthState(this.requireJwtSecret());
    const authUrl = client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: [...GOOGLE_LOGIN_SCOPES],
      state,
    });
    return { authUrl, state };
  }

  async completeCallback(
    code: string,
    state: string,
    expectedState: string | undefined,
  ): Promise<GoogleLoginCompleteResult> {
    this.requireProduction();

    if (!expectedState || state !== expectedState) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: "Invalid OAuth state",
        code: GOOGLE_LOGIN_CODE.INVALID_STATE,
      });
    }
    if (!code) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: "Missing OAuth code",
        code: GOOGLE_LOGIN_CODE.INVALID_STATE,
      });
    }

    try {
      verifyGoogleLoginOAuthState(state, this.requireJwtSecret());
    } catch {
      throw new UnauthorizedException({
        statusCode: 401,
        message: "Invalid OAuth state",
        code: GOOGLE_LOGIN_CODE.INVALID_STATE,
      });
    }

    this.requireEncryptionKey();
    const client = this.requireOAuthClient();
    const { tokens } = await client.getToken(code);
    const idToken = tokens.id_token;
    if (!idToken) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: "Google did not return id_token",
        code: GOOGLE_LOGIN_CODE.NO_EMAIL,
      });
    }

    const clientId = this.config.get<string>(ENV_GOOGLE_CLIENT_ID);
    if (!clientId) {
      throw new ServiceUnavailableException({
        statusCode: 503,
        message: "Google login is not configured (GOOGLE_CLIENT_ID)",
        code: GOOGLE_LOGIN_CODE.CONFIG,
      });
    }

    const ticket = await client.verifyIdToken({
      idToken,
      audience: clientId,
    });
    const payload = ticket.getPayload();
    const email = payload?.email;
    if (!email || payload?.email_verified === false) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: "Google account email missing or unverified",
        code: GOOGLE_LOGIN_CODE.NO_EMAIL,
      });
    }

    let user = await this.prisma.user.findUnique({ where: { login: email } });
    if (!user) {
      try {
        user = await this.prisma.user.create({
          data: { login: email, passwordHash: null },
        });
        this.logger.log(`Google login created user login=${email}`);
      } catch (err) {
        if (
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === "P2002"
        ) {
          user = await this.prisma.user.findUnique({ where: { login: email } });
          if (!user) {
            throw err;
          }
          this.logger.log(
            `Google login race resolved to existing login=${email}`,
          );
        } else {
          throw err;
        }
      }
    } else {
      this.logger.log(`Google login existing user login=${email}`);
    }

    const refresh = tokens.refresh_token;
    if (refresh) {
      const ciphertext = encryptGoogleRefreshToken(refresh);
      await this.prisma.user.update({
        where: { id: user.id },
        data: { googleRefreshToken: ciphertext },
      });
    } else if (!user.googleRefreshToken) {
      // R1: brak nowego refresh i brak SoT — nie domykaj sesji „niby z Sheets”
      throw new ServiceUnavailableException({
        statusCode: 503,
        message:
          "Google did not return a refresh_token; revoke app access and retry with prompt=consent",
        code: GOOGLE_LOGIN_CODE.NO_REFRESH_TOKEN,
      });
    }

    return {
      user: { id: asUserId(user.id), login: user.login },
    };
  }

  private requireJwtSecret(): string {
    const secret = this.config.get<string>("JWT_SECRET");
    if (!secret) {
      throw new Error("JWT_SECRET is not set");
    }
    return secret;
  }

  private requireEncryptionKey(): void {
    const rawKey = this.config.get<string>(ENV_GOOGLE_TOKEN_ENCRYPTION_KEY);
    if (!rawKey) {
      throw new ServiceUnavailableException({
        statusCode: 503,
        message: "Google login is not configured (GOOGLE_TOKEN_ENCRYPTION_KEY)",
        code: GOOGLE_LOGIN_CODE.CONFIG,
      });
    }
    if (Buffer.from(rawKey, "base64").length !== ENCRYPTION_KEY_BYTES) {
      throw new ServiceUnavailableException({
        statusCode: 503,
        message: "Google login is not configured (GOOGLE_TOKEN_ENCRYPTION_KEY)",
        code: GOOGLE_LOGIN_CODE.CONFIG,
      });
    }
  }

  private requireOAuthClient(): OAuth2Client {
    const clientId = this.config.get<string>(ENV_GOOGLE_CLIENT_ID);
    const clientSecret = this.config.get<string>(ENV_GOOGLE_CLIENT_SECRET);
    const redirectUri = this.config.get<string>(ENV_GOOGLE_LOGIN_REDIRECT_URI);
    if (!clientId || !clientSecret || !redirectUri) {
      throw new ServiceUnavailableException({
        statusCode: 503,
        message:
          "Google login is not configured (GOOGLE_CLIENT_ID / SECRET / GOOGLE_LOGIN_REDIRECT_URI)",
        code: GOOGLE_LOGIN_CODE.CONFIG,
      });
    }
    return new OAuth2Client(clientId, clientSecret, redirectUri);
  }
}
