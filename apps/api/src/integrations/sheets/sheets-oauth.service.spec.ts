import { UnauthorizedException } from "@nestjs/common";
import { SheetsOauthService } from "./sheets-oauth.service";

describe("sheets_oauth_service", () => {
  it("completeCallback rejects invalid state", async () => {
    const service = new SheetsOauthService();
    await expect(
      service.completeCallback("code", "state-a", "state-b"),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("completeCallback rejects missing expected state", async () => {
    const service = new SheetsOauthService();
    await expect(
      service.completeCallback("code", "state-a", undefined),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
