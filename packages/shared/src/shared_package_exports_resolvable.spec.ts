import * as barrel from "./index";
import {
  SHEETS_SYNC_QUEUE,
  currentSegmentDurationMs,
  sessionWorkDurationMs,
} from "./index";

describe("shared_package_exports_resolvable", () => {
  it("exports domain primitives", () => {
    expect(SHEETS_SYNC_QUEUE).toBe("sheets.sync-row");
    expect(typeof sessionWorkDurationMs).toBe("function");
    expect(typeof currentSegmentDurationMs).toBe("function");
    expect(typeof barrel.meetsRegisterPasswordPolicy).toBe("function");
  });

  it("keeps crypto off the main barrel", () => {
    expect("encryptGoogleRefreshToken" in barrel).toBe(false);
    expect("decryptGoogleRefreshToken" in barrel).toBe(false);
  });
});
