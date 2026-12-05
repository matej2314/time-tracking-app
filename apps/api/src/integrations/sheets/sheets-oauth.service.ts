import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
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
} from "./sheets-oauth.constants";
import { signSheetsOAuthState, verifySheetsOAuthState } from "./oauth-state";

const ENCRYPTION_KEY_BYTES = 32;

export type SheetsOauthStart = {
  authUrl: string;
  state: string;
};

@Injectable()
export class SheetsOauthService {
  private readonly logger = new Logger(SheetsOauthService.name);

  constructor(private readonly prisma: PrismaService) {}

  createStart(userId: string): SheetsOauthStart {
    this.requireEncryptionKey();
    const client = this.requireOAuthClient();
    const state = signSheetsOAuthState(userId);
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
  ): Promise<void> {
    if (!expectedState || state !== expectedState) {
      throw new UnauthorizedException("Invalid OAuth state");
    }
    if (!code) {
      throw new UnauthorizedException("Missing OAuth code");
    }

    let userId: string;
    try {
      userId = verifySheetsOAuthState(state).u;
    } catch {
      throw new UnauthorizedException("Invalid OAuth state");
    }

    this.requireEncryptionKey();
    const client = this.requireOAuthClient();
    const { tokens } = await client.getToken(code);
    const refresh = tokens.refresh_token;
    if (!refresh) {
      throw new ServiceUnavailableException(
        "Google did not return a refresh_token; revoke app access and retry with prompt=consent",
      );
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
        throw new UnauthorizedException("Invalid OAuth state");
      }
      throw err;
    }

    this.logger.log(`Sheets OAuth linked for userId=${userId}`);
  }

  private requireEncryptionKey(): void {
    const rawKey = process.env[ENV_GOOGLE_TOKEN_ENCRYPTION_KEY];
    if (!rawKey) {
      throw new ServiceUnavailableException(
        "Sheets OAuth is not configured (GOOGLE_TOKEN_ENCRYPTION_KEY)",
      );
    }
    if (Buffer.from(rawKey, "base64").length !== ENCRYPTION_KEY_BYTES) {
      throw new ServiceUnavailableException(
        "Sheets OAuth is not configured (GOOGLE_TOKEN_ENCRYPTION_KEY)",
      );
    }
  }

  private requireOAuthClient(): OAuth2Client {
    const clientId = process.env[ENV_GOOGLE_CLIENT_ID];
    const clientSecret = process.env[ENV_GOOGLE_CLIENT_SECRET];
    const redirectUri = process.env[ENV_GOOGLE_REDIRECT_URI];
    if (!clientId || !clientSecret || !redirectUri) {
      throw new ServiceUnavailableException(
        "Sheets OAuth is not configured (GOOGLE_CLIENT_ID / SECRET / REDIRECT_URI)",
      );
    }
    return new OAuth2Client(clientId, clientSecret, redirectUri);
  }
}
