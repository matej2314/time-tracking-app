import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import { AuthService } from "./auth.service";
import { ACCESS_COOKIE } from "./auth.constants";
import type { AuthUser } from "./auth-user";

export type AuthedRequest = Request & { user?: AuthUser };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const token = req.cookies?.[ACCESS_COOKIE] as string | undefined;
    const user = await this.auth.userFromAccessToken(token);
    if (!user) {
      throw new UnauthorizedException("Authentication required");
    }
    req.user = user;
    return true;
  }
}
