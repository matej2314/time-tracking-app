import type { StatsAggRow } from "./aggregate-stats";
import { generalFrom } from "./general-stats";

const empA = "ffffffff-ffff-4fff-8fff-ffffffffffff";
const projectA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const projectB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function row(input: {
  type?: "work" | "pause";
  startedAt: string;
  endedAt: string;
  projectId?: string;
  projectName?: string;
  deletedAt?: Date | null;
  employer?: { id: string; name: string; isSystem: boolean } | null;
}): StatsAggRow {
  const employer =
    input.employer === undefined
      ? { id: empA, name: "Emp", isSystem: false }
      : input.employer;
  return {
    type: input.type ?? "work",
    startedAt: new Date(input.startedAt),
    endedAt: new Date(input.endedAt),
    taskId: null,
    task: null,
    tracking: {
      id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      startedAt: new Date(input.startedAt),
      stoppedAt: new Date(input.endedAt),
      isSynced: false,
      projectId: input.projectId ?? projectA,
      project: {
        name: input.projectName ?? "Alpha",
        deletedAt: input.deletedAt ?? null,
        employerId: employer == null ? null : employer.id,
        employer,
        hasSheet: false,
      },
    },
  };
}

describe("generalFrom", () => {
  const now = new Date("2026-03-10T12:00:00.000Z");

  it("counts live catalog projects and skips deleted", () => {
    const general = generalFrom({
      closedRows: [],
      catalog: [
        {
          id: projectA,
          name: "Alpha",
          deletedAt: null,
          employerId: empA,
          employer: { id: empA, name: "Emp", isSystem: false },
        },
        {
          id: projectB,
          name: "Gone",
          deletedAt: new Date("2026-03-01T00:00:00.000Z"),
          employerId: empA,
          employer: { id: empA, name: "Emp", isSystem: false },
        },
      ],
      now,
    });
    expect(general.employerProjectCounts).toEqual([
      {
        key: empA,
        name: "Emp",
        employerIsSystem: false,
        projectCount: 1,
      },
    ]);
    expect(general.days).toEqual([]);
  });

  it("builds cumulative work and keeps deleted project hours", () => {
    const general = generalFrom({
      closedRows: [
        row({
          startedAt: "2026-03-08T10:00:00.000Z",
          endedAt: "2026-03-08T11:00:00.000Z",
          deletedAt: new Date("2026-03-09T00:00:00.000Z"),
        }),
        row({
          type: "pause",
          startedAt: "2026-03-08T11:00:00.000Z",
          endedAt: "2026-03-08T11:30:00.000Z",
        }),
      ],
      catalog: [],
      now,
    });
    expect(general.days[0]).toBe("2026-03-08");
    expect(general.days.at(-1)).toBe("2026-03-10");
    const series = general.projectHours[0];
    expect(series?.name).toBe("Alpha");
    expect(
      series?.points.find((p) => p.ymd === "2026-03-08")?.workDurationMs,
    ).toBe(3_600_000);
    expect(
      series?.points.find((p) => p.ymd === "2026-03-10")?.workDurationMs,
    ).toBe(3_600_000);
  });

  it("splits work across Warsaw midnight", () => {
    const general = generalFrom({
      closedRows: [
        row({
          startedAt: "2026-03-29T21:30:00.000Z",
          endedAt: "2026-03-29T23:30:00.000Z",
        }),
      ],
      catalog: [],
      now: new Date("2026-03-30T12:00:00.000Z"),
    });
    expect(general.days).toEqual(["2026-03-29", "2026-03-30"]);
    const points = general.employerHours[0]?.points ?? [];
    expect(points).toHaveLength(2);
    expect(points[1]?.workDurationMs).toBe(7_200_000);
    expect(points[0]?.workDurationMs).toBeGreaterThan(0);
    expect(points[0]?.workDurationMs).toBeLessThan(7_200_000);
  });
});
