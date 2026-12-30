import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { REFRESH_COOKIE } from "./auth.constants";
import { AuthGuard } from "./auth.guard";
import { CurrentUser } from "./current-user.decorator";
import { Throttle } from "@nestjs/throttler";
import type { AuthMeUser, AuthUser } from "./auth-user";
import type { Request, Response } from "express";
import {
  GOOGLE_LOGIN_CODE,
  GOOGLE_LOGIN_OAUTH_STATE_COOKIE,
} from "./google-login.constants";
import { GOOGLE_LOGIN_OAUTH_STATE_MAX_AGE_MS } from "./google-login-oauth-state";
import { GoogleLoginService } from "./google-login.service";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly googleLogin: GoogleLoginService,
  ) {}

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("register")
  @HttpCode(201)
  async register(@Body() body: RegisterDto): Promise<{ user: AuthUser }> {
    const user = await this.auth.register(body.email, body.password);
    return { user };
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("login")
  @HttpCode(200)
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: AuthUser }> {
    const user = await this.auth.login(body.login, body.password, res);
    return { user };
  }

  @Post("refresh")
  @HttpCode(200)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: AuthUser }> {
    const refresh = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    const user = await this.auth.refresh(refresh, res);
    return { user };
  }

  @Post("logout")
  @HttpCode(204)
  @UseGuards(AuthGuard)
  logout(
    @Res({ passthrough: true }) res: Response,
    @CurrentUser() _user: AuthUser,
  ): void {
    this.auth.logout(res);
  }

  @Get("me")
  @UseGuards(AuthGuard)
  async me(
    @CurrentUser() user: AuthUser,
  ): Promise<{ user: AuthMeUser }> {
    const hasSheetsCredential = await this.auth.findUserCredentialFlag(
      user.id,
    );
    return {
      user: {
        id: user.id,
        login: user.login,
        hasSheetsCredential,
        isAdmin: this.auth.isAdmin(user.login),
      },
    };
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Get("google")
  startGoogle(@Res() res: Response): void {
    const { authUrl, state } = this.googleLogin.createStart();
    res.cookie(GOOGLE_LOGIN_OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.COOKIE_SECURE === "true",
      maxAge: GOOGLE_LOGIN_OAUTH_STATE_MAX_AGE_MS,
    });
    res.redirect(302, authUrl);
  }

  @Get("google/callback")
  async googleCallback(
    @Query("code") code: string | undefined,
    @Query("state") state: string | undefined,
    @Query("error") oauthError: string | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: AuthUser }> {
    if (oauthError) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: oauthError,
        code:
          oauthError === "access_denied"
            ? GOOGLE_LOGIN_CODE.DENIED
            : GOOGLE_LOGIN_CODE.GOOGLE_ERROR,
      });
    }
    const expected = req.cookies?.[GOOGLE_LOGIN_OAUTH_STATE_COOKIE] as
      | string
      | undefined;
    if (!code || !state) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: "Missing OAuth code or state",
        code: GOOGLE_LOGIN_CODE.INVALID_STATE,
      });
    }
    const result = await this.googleLogin.completeCallback(
      code,
      state,
      expected,
    );
    res.clearCookie(GOOGLE_LOGIN_OAUTH_STATE_COOKIE, { path: "/" });
    this.auth.establishSession(res, result.user.id);
    return { user: result.user };
  }
}
