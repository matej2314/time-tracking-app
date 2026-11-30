import {
  assertSessionTransition,
  currentSegmentDurationMs,
  sessionWorkDurationMs,
} from "./index";
import { asProjectId, asTrackingId } from "../ids";

const trackingId = asTrackingId("11111111-1111-4111-8111-111111111111");
const projectId = asProjectId("22222222-2222-4222-8222-222222222222");

describe("shared_session_duration_sums_closed_intervals", () => {
  it("sums closed work intervals only by their bounds", () => {
    const start = new Date("2026-01-01T10:00:00.000Z");
    const mid = new Date("2026-01-01T10:30:00.000Z");
    const end = new Date("2026-01-01T11:00:00.000Z");
    const ms = sessionWorkDurationMs([
      { type: "work", startedAt: start, endedAt: mid },
      { type: "work", startedAt: mid, endedAt: end },
    ]);
    expect(ms).toBe(60 * 60 * 1000);
  });
});

describe("shared_session_duration_includes_open_interval_until_now", () => {
  it("counts open work interval until now", () => {
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const now = new Date("2026-01-01T10:15:00.000Z");
    const ms = sessionWorkDurationMs(
      [{ type: "work", startedAt, endedAt: null }],
      now,
    );
    expect(ms).toBe(15 * 60 * 1000);
  });
});

describe("shared_session_duration_ignores_pause_intervals", () => {
  it("sums only work when mix of work and pause", () => {
    const t0 = new Date("2026-01-01T10:00:00.000Z");
    const t1 = new Date("2026-01-01T10:30:00.000Z");
    const t2 = new Date("2026-01-01T10:40:00.000Z");
    const t3 = new Date("2026-01-01T11:00:00.000Z");
    const ms = sessionWorkDurationMs([
      { type: "work", startedAt: t0, endedAt: t1 },
      { type: "pause", startedAt: t1, endedAt: t2 },
      { type: "work", startedAt: t2, endedAt: t3 },
    ]);
    expect(ms).toBe(50 * 60 * 1000);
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

describe("display_running_uses_open_interval_only", () => {
  it("after resume shows only the open segment, not session sum", () => {
    const firstStart = new Date("2026-01-01T10:00:00.000Z");
    const firstEnd = new Date("2026-01-01T10:30:00.000Z");
    const resumeStart = new Date("2026-01-01T10:40:00.000Z");
    const now = new Date("2026-01-01T10:45:00.000Z");
    const ms = currentSegmentDurationMs(
      {
        status: "running",
        trackingId,
        projectId,
        startedAt: firstStart,
        intervals: [
          { type: "work", startedAt: firstStart, endedAt: firstEnd },
          { type: "pause", startedAt: firstEnd, endedAt: resumeStart },
          { type: "work", startedAt: resumeStart, endedAt: null },
        ],
      },
      now,
    );
    expect(ms).toBe(5 * 60 * 1000);
    expect(
      sessionWorkDurationMs(
        [
          { type: "work", startedAt: firstStart, endedAt: firstEnd },
          { type: "pause", startedAt: firstEnd, endedAt: resumeStart },
          { type: "work", startedAt: resumeStart, endedAt: null },
        ],
        now,
      ),
    ).toBe(35 * 60 * 1000);
  });
});

describe("display_pause_counts_from_open_pause", () => {
  it("in paused counts from open pause startedAt to now", () => {
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const workEnded = new Date("2026-01-01T10:20:00.000Z");
    const now = new Date("2026-01-01T10:25:00.000Z");
    const ms = currentSegmentDurationMs(
      {
        status: "paused",
        trackingId,
        projectId,
        startedAt,
        intervals: [
          { type: "work", startedAt, endedAt: workEnded },
          { type: "pause", startedAt: workEnded, endedAt: null },
        ],
      },
      now,
    );
    expect(ms).toBe(5 * 60 * 1000);
  });
});

describe("display_pause_legacy_fallback_last_ended_at", () => {
  it("without open pause uses last endedAt", () => {
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const endedAt = new Date("2026-01-01T10:20:00.000Z");
    const now = new Date("2026-01-01T10:25:00.000Z");
    const ms = currentSegmentDurationMs(
      {
        status: "paused",
        trackingId,
        projectId,
        startedAt,
        intervals: [{ type: "work", startedAt, endedAt }],
      },
      now,
    );
    expect(ms).toBe(5 * 60 * 1000);
  });
});

describe("display_idle_or_stopped_is_zero", () => {
  it("null session and stopped session yield 0", () => {
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const stoppedAt = new Date("2026-01-01T11:00:00.000Z");
    const now = new Date("2026-01-01T12:00:00.000Z");
    expect(currentSegmentDurationMs(null, now)).toBe(0);
    expect(
      currentSegmentDurationMs(
        {
          status: "stopped",
          trackingId,
          projectId,
          startedAt,
          stoppedAt,
          intervals: [{ type: "work", startedAt, endedAt: stoppedAt }],
        },
        now,
      ),
    ).toBe(0);
  });
});
