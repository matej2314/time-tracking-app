import {
  Controller,
  Get,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Request, Response } from "express";
import { AuthGuard, type AuthedRequest } from "../../auth/auth.guard";
import {
  SHEETS_OAUTH_CODE,
  SHEETS_OAUTH_STATE_COOKIE,
} from "./sheets-oauth.constants";
import { SHEETS_OAUTH_STATE_MAX_AGE_MS } from "./oauth-state";
import { SheetsOauthService } from "./sheets-oauth.service";

@Controller("integrations/sheets")
export class SheetsOauthController {
  constructor(
    private readonly oauth: SheetsOauthService,
    private readonly config: ConfigService,
  ) {}

  @Get("start")
  @UseGuards(AuthGuard)
  start(@Req() req: AuthedRequest, @Res() res: Response): void {
    const user = req.user;
    if (!user) {
      throw new UnauthorizedException("Authentication required");
    }
    const { authUrl, state } = this.oauth.createStart(user.id);
    res.cookie(SHEETS_OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: this.config.get<string>("COOKIE_SECURE") === "true",
      maxAge: SHEETS_OAUTH_STATE_MAX_AGE_MS,
    });
    res.redirect(302, authUrl);
  }

  @Get("callback")
  async callback(
    @Query("code") code: string | undefined,
    @Query("state") state: string | undefined,
    @Query("error") oauthError: string | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ ok: true; code: string }> {
    if (oauthError) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: oauthError,
        code:
          oauthError === "access_denied"
            ? SHEETS_OAUTH_CODE.DENIED
            : SHEETS_OAUTH_CODE.GOOGLE_ERROR,
      });
    }

    const expected = req.cookies?.[SHEETS_OAUTH_STATE_COOKIE] as
      | string
      | undefined;
    if (!code || !state) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: "Missing OAuth code or state",
        code: SHEETS_OAUTH_CODE.INVALID_STATE,
      });
    }
    const result = await this.oauth.completeCallback(code, state, expected);
    res.clearCookie(SHEETS_OAUTH_STATE_COOKIE, { path: "/" });
    return {
      ok: true,
      code:
        result.outcome === "already_linked"
          ? SHEETS_OAUTH_CODE.ALREADY_LINKED
          : SHEETS_OAUTH_CODE.LINKED,
    };
  }
}
