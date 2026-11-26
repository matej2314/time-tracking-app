import { describe, expect, it } from "vitest";
import { PING } from "@time-tracking/shared";

describe("shared_package_exports_resolvable", () => {
  it("returns the expected minimal export", () => {
    expect(PING).toBe("pong");
  });
});
