import { assertSessionTransition, sessionWorkDurationMs } from "./session";

describe("shared_session_duration_sums_closed_intervals", () => {
  it("sums closed intervals only by their bounds", () => {
    const start = new Date("2026-01-01T10:00:00.000Z");
    const mid = new Date("2026-01-01T10:30:00.000Z");
    const end = new Date("2026-01-01T11:00:00.000Z");
    const ms = sessionWorkDurationMs([
      { startedAt: start, endedAt: mid },
      { startedAt: mid, endedAt: end },
    ]);
    expect(ms).toBe(60 * 60 * 1000);
  });
});

describe("shared_session_duration_includes_open_interval_until_now", () => {
  it("counts open interval until now", () => {
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const now = new Date("2026-01-01T10:15:00.000Z");
    const ms = sessionWorkDurationMs([{ startedAt, endedAt: null }], now);
    expect(ms).toBe(15 * 60 * 1000);
  });
});

describe("shared_invalid_status_transition_rejected", () => {
  it("rejects illegal transitions", () => {
    expect(() =>
      assertSessionTransition(null, "paused", "pause"),
    ).toThrow(/Invalid session transition/);
    expect(() =>
      assertSessionTransition("stopped", "running", "resume"),
    ).toThrow(/Invalid session transition/);
  });
});
