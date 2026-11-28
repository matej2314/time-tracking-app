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
import { REFRESH_COOKIE } from "./auth.constants";
import { AuthGuard } from "./auth.guard";
import { CurrentUser } from "./current-user.decorator";
import type { AuthUser } from "./auth-user";
import type { Request, Response } from "express";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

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
