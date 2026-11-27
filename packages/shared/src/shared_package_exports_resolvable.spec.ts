import { SHEETS_SYNC_QUEUE, sessionWorkDurationMs } from "./index";

describe("shared_package_exports_resolvable", () => {
  it("exports domain primitives", () => {
    expect(SHEETS_SYNC_QUEUE).toBe("sheets.sync-row");
    expect(typeof sessionWorkDurationMs).toBe("function");
  });
});
