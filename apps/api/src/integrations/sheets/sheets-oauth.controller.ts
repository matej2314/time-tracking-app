import {
  Controller,
  Get,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { AuthGuard } from "../../auth/auth.guard";
import { SHEETS_OAUTH_STATE_COOKIE } from "./sheets-oauth.constants";
import { SheetsOauthService } from "./sheets-oauth.service";

@Controller("integrations/sheets")
export class SheetsOauthController {
  constructor(private readonly oauth: SheetsOauthService) {}

  @Get("start")
  @UseGuards(AuthGuard)
  start(@Res() res: Response): void {
    const { authUrl, state } = this.oauth.createStart();
    res.cookie(SHEETS_OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.COOKIE_SECURE === "true",
      maxAge: 10 * 60 * 1000,
    });
    res.redirect(302, authUrl);
  }

  @Get("callback")
  async callback(
    @Query("code") code: string | undefined,
    @Query("state") state: string | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ ok: true }> {
    const expected = req.cookies?.[SHEETS_OAUTH_STATE_COOKIE] as
      | string
      | undefined;
    if (!code || !state) {
      throw new UnauthorizedException("Missing OAuth code or state");
    }
    await this.oauth.completeCallback(code, state, expected);
    res.clearCookie(SHEETS_OAUTH_STATE_COOKIE, { path: "/" });
    return { ok: true };
  }
}
