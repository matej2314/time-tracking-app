import {
  clipSpan,
  previousWarsawPeriodBounds,
  splitByWarsawHour,
  splitByWarsawMidnight,
  warsawInclusiveDayCount,
} from "./stats-slice";
import { warsawDayEndUtc, warsawDayStartUtc } from "./warsaw-calendar";

describe("stats-slice", () => {
  it("clips to the query range", () => {
    const clipped = clipSpan(
      new Date("2026-03-08T10:00:00.000Z"),
      new Date("2026-03-08T12:00:00.000Z"),
      new Date("2026-03-08T11:00:00.000Z"),
      new Date("2026-03-08T13:00:00.000Z"),
    );
    expect(clipped?.startedAt.toISOString()).toBe("2026-03-08T11:00:00.000Z");
    expect(clipped?.endedAt.toISOString()).toBe("2026-03-08T12:00:00.000Z");
  });

  it("splits a span across Warsaw midnight", () => {
    const parts = splitByWarsawMidnight({
      startedAt: new Date("2026-03-29T21:30:00.000Z"),
      endedAt: new Date("2026-03-29T23:30:00.000Z"),
    });
    expect(parts).toHaveLength(2);
    expect(parts[0]?.endedAt.toISOString()).toBe("2026-03-29T22:00:00.000Z");
    expect(parts[1]?.startedAt.toISOString()).toBe("2026-03-29T22:00:00.000Z");
  });

  it("splits work across Warsaw hours", () => {
    const parts = splitByWarsawHour({
      startedAt: new Date("2026-03-08T10:30:00.000Z"),
      endedAt: new Date("2026-03-08T12:15:00.000Z"),
    });
    expect(parts.length).toBeGreaterThanOrEqual(3);
    const total = parts.reduce(
      (n, p) => n + (p.endedAt.getTime() - p.startedAt.getTime()),
      0,
    );
    expect(total).toBe(105 * 60_000);
  });

  it("builds the previous period with the same Warsaw day count", () => {
    const from = warsawDayStartUtc(2026, 3, 1);
    const to = warsawDayEndUtc(2026, 3, 31);
    expect(warsawInclusiveDayCount(from, to)).toBe(31);
    const prev = previousWarsawPeriodBounds(from, to);
    expect(warsawInclusiveDayCount(prev.from, prev.to)).toBe(31);
    expect(prev.to.getTime()).toBeLessThan(from.getTime());
  });
});
