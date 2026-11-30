import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { OAuth2Client } from "google-auth-library";
import { randomBytes } from "node:crypto";
import {
  ENV_GOOGLE_CLIENT_ID,
  ENV_GOOGLE_CLIENT_SECRET,
  ENV_GOOGLE_REDIRECT_URI,
  ENV_GOOGLE_REFRESH_TOKEN,
  GOOGLE_SHEETS_SCOPES,
} from "./sheets-oauth.constants";
import { upsertGoogleRefreshToken } from "./upsert-google-env";

export type SheetsOauthStart = {
  authUrl: string;
  state: string;
};

@Injectable()
export class SheetsOauthService {
  private readonly logger = new Logger(SheetsOauthService.name);

  createStart(): SheetsOauthStart {
    const client = this.requireOAuthClient();
    const state = randomBytes(24).toString("hex");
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

    const client = this.requireOAuthClient();
    const { tokens } = await client.getToken(code);
    const refresh = tokens.refresh_token;
    if (!refresh) {
      throw new ServiceUnavailableException(
        "Google did not return a refresh_token; revoke app access and retry with prompt=consent",
      );
    }

    const envPath = upsertGoogleRefreshToken(refresh);
    // Mirror into current process; worker needs restart or own reload of `.env.google`.
    process.env[ENV_GOOGLE_REFRESH_TOKEN] = refresh;

    this.logger.log(`Sheets OAuth linked; refresh token upserted to ${envPath}`);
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
