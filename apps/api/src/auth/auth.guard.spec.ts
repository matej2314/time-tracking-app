import { jest } from "@jest/globals";
import { UnauthorizedException, type ExecutionContext } from "@nestjs/common";
import { asUserId } from "@time-tracking/shared";
import { ACCESS_COOKIE } from "./auth.constants";
import { AuthGuard, type AuthedRequest } from "./auth.guard";
import type { AuthUser } from "./auth-user";
import type { AuthService } from "./auth.service";

const demoUser: AuthUser = {
  id: asUserId("11111111-1111-4111-8111-111111111111"),
  login: "demo",
};

function mockContext(req: AuthedRequest): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => req,
    }),
  } as ExecutionContext;
}

describe("AuthGuard dual auth", () => {
  it("accepts valid Bearer and does not fall back to cookie", async () => {
    const auth = {
      userFromApiAccessKey: jest.fn(async () => demoUser),
      userFromAccessToken: jest.fn(async () => demoUser),
    };
    const guard = new AuthGuard(auth as unknown as AuthService);
    const req = {
      headers: { authorization: "Bearer good-key" },
      cookies: { [ACCESS_COOKIE]: "cookie-token" },
    } as AuthedRequest;

    await expect(guard.canActivate(mockContext(req))).resolves.toBe(true);
    expect(req.user).toEqual(demoUser);
    expect(auth.userFromApiAccessKey).toHaveBeenCalledWith("good-key");
    expect(auth.userFromAccessToken).not.toHaveBeenCalled();
  });

  it("rejects wrong Bearer even with valid cookie", async () => {
    const auth = {
      userFromApiAccessKey: jest.fn(async () => null),
      userFromAccessToken: jest.fn(async () => demoUser),
    };
    const guard = new AuthGuard(auth as unknown as AuthService);
    const req = {
      headers: { authorization: "Bearer wrong-key" },
      cookies: { [ACCESS_COOKIE]: "cookie-token" },
    } as AuthedRequest;

    await expect(guard.canActivate(mockContext(req))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(auth.userFromAccessToken).not.toHaveBeenCalled();
  });

  it("uses cookie path when Authorization Bearer is absent", async () => {
    const auth = {
      userFromApiAccessKey: jest.fn(async () => null),
      userFromAccessToken: jest.fn(async () => demoUser),
    };
    const guard = new AuthGuard(auth as unknown as AuthService);
    const req = {
      headers: {},
      cookies: { [ACCESS_COOKIE]: "cookie-token" },
    } as AuthedRequest;

    await expect(guard.canActivate(mockContext(req))).resolves.toBe(true);
    expect(req.user).toEqual(demoUser);
    expect(auth.userFromApiAccessKey).not.toHaveBeenCalled();
    expect(auth.userFromAccessToken).toHaveBeenCalledWith("cookie-token");
  });
});
