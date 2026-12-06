import {
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { REFRESH_COOKIE } from "./auth.constants";
import { AuthGuard } from "./auth.guard";
import { CurrentUser } from "./current-user.decorator";
import { Throttle } from "@nestjs/throttler";
import type { AuthUser } from "./auth-user";
import type { Request, Response } from "express";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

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
}
