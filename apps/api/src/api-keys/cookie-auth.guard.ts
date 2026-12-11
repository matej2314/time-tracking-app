import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { AuthService } from "../auth/auth.service";
import { ACCESS_COOKIE } from "../auth/auth.constants";
import type { AuthedRequest } from "../auth/auth.guard";

function hasBearer(authorization: string | undefined): boolean {
  return /^Bearer\s+\S+/i.test(authorization ?? "");
}

@Injectable()
export class CookieAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const authorization =
      typeof req.headers.authorization === "string"
        ? req.headers.authorization
        : undefined;
    if (hasBearer(authorization)) {
      throw new UnauthorizedException("Authentication required");
    }
    const token = req.cookies?.[ACCESS_COOKIE] as string | undefined;
    const user = await this.auth.userFromAccessToken(token);
    if (!user) {
      throw new UnauthorizedException("Authentication required");
    }
    req.user = user;
    return true;
  }
}
