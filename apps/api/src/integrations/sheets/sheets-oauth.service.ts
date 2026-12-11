import {
  Injectable,
  Logger,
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
import { PrismaService } from "../../prisma/prisma.service";
import {
  ENV_GOOGLE_CLIENT_ID,
  ENV_GOOGLE_CLIENT_SECRET,
  ENV_GOOGLE_REDIRECT_URI,
  GOOGLE_SHEETS_SCOPES,
  SHEETS_OAUTH_CODE,
} from "./sheets-oauth.constants";
import { signSheetsOAuthState, verifySheetsOAuthState } from "./oauth-state";

const ENCRYPTION_KEY_BYTES = 32;

export type SheetsOauthStart = {
  authUrl: string;
  state: string;
};

export type SheetsOauthCompleteResult =
  | { outcome: "linked" }
  | { outcome: "already_linked" };

@Injectable()
export class SheetsOauthService {
  private readonly logger = new Logger(SheetsOauthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  createStart(userId: string): SheetsOauthStart {
    this.requireEncryptionKey();
    const client = this.requireOAuthClient();
    const state = signSheetsOAuthState(userId, this.requireJwtSecret());
    const authUrl = client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: [...GOOGLE_SHEETS_SCOPES],
      state,
    });
    return { authUrl, state };
  }

  async completeCallback(
    code: string,
    state: string,
    expectedState: string | undefined,
  ): Promise<SheetsOauthCompleteResult> {
    if (!expectedState || state !== expectedState) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: "Invalid OAuth state",
        code: SHEETS_OAUTH_CODE.INVALID_STATE,
      });
    }
    if (!code) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: "Missing OAuth code",
        code: SHEETS_OAUTH_CODE.INVALID_STATE,
      });
    }

    let userId: string;
    try {
      userId = verifySheetsOAuthState(state, this.requireJwtSecret()).u;
    } catch {
      throw new UnauthorizedException({
        statusCode: 401,
        message: "Invalid OAuth state",
        code: SHEETS_OAUTH_CODE.INVALID_STATE,
      });
    }

    this.requireEncryptionKey();
    const client = this.requireOAuthClient();
    const { tokens } = await client.getToken(code);
    const refresh = tokens.refresh_token;

    // R1: Google often omits refresh_token on re-consent when already granted.
    if (!refresh) {
      const existing = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { googleRefreshToken: true },
      });
      if (existing?.googleRefreshToken) {
        this.logger.log(
          `Sheets OAuth re-auth without new refresh_token; keeping existing for userId=${userId}`,
        );
        return { outcome: "already_linked" };
      }
      throw new ServiceUnavailableException({
        statusCode: 503,
        message:
          "Google did not return a refresh_token; revoke app access and retry with prompt=consent",
        code: SHEETS_OAUTH_CODE.NO_REFRESH_TOKEN,
      });
    }

    const ciphertext = encryptGoogleRefreshToken(refresh);

    try {
      await this.prisma.user.update({
        where: { id: userId },
        data: { googleRefreshToken: ciphertext },
      });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2025"
      ) {
        throw new UnauthorizedException({
          statusCode: 401,
          message: "Invalid OAuth state",
          code: SHEETS_OAUTH_CODE.INVALID_STATE,
        });
      }
      throw err;
    }

    this.logger.log(`Sheets OAuth linked for userId=${userId}`);
    return { outcome: "linked" };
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
        message: "Sheets OAuth is not configured (GOOGLE_TOKEN_ENCRYPTION_KEY)",
        code: SHEETS_OAUTH_CODE.CONFIG,
      });
    }
    if (Buffer.from(rawKey, "base64").length !== ENCRYPTION_KEY_BYTES) {
      throw new ServiceUnavailableException({
        statusCode: 503,
        message: "Sheets OAuth is not configured (GOOGLE_TOKEN_ENCRYPTION_KEY)",
        code: SHEETS_OAUTH_CODE.CONFIG,
      });
    }
  }

  private requireOAuthClient(): OAuth2Client {
    const clientId = this.config.get<string>(ENV_GOOGLE_CLIENT_ID);
    const clientSecret = this.config.get<string>(ENV_GOOGLE_CLIENT_SECRET);
    const redirectUri = this.config.get<string>(ENV_GOOGLE_REDIRECT_URI);
    if (!clientId || !clientSecret || !redirectUri) {
      throw new ServiceUnavailableException({
        statusCode: 503,
        message:
          "Sheets OAuth is not configured (GOOGLE_CLIENT_ID / SECRET / REDIRECT_URI)",
        code: SHEETS_OAUTH_CODE.CONFIG,
      });
    }
    return new OAuth2Client(clientId, clientSecret, redirectUri);
  }
}
