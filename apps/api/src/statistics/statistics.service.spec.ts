import { jest } from "@jest/globals";
import { BadRequestException } from "@nestjs/common";
import { asProjectId, asUserId } from "@time-tracking/shared";
import { StatisticsService } from "./statistics.service";

const userId = asUserId("11111111-1111-4111-8111-111111111111");
const from = new Date("2026-03-08T00:00:00.000Z");
const to = new Date("2026-03-08T23:59:59.999Z");

describe("StatisticsService.day", () => {
  it("sums work/pause, per-project pause, and ordered segments", async () => {
    const findMany = jest.fn(async () => [
      {
        type: "work" as const,
        startedAt: new Date("2026-03-08T10:00:00.000Z"),
        endedAt: new Date("2026-03-08T11:00:00.000Z"),
        tracking: {
          projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          project: { name: "Alpha" },
        },
      },
      {
        type: "pause" as const,
        startedAt: new Date("2026-03-08T11:00:00.000Z"),
        endedAt: new Date("2026-03-08T11:15:00.000Z"),
        tracking: {
          projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          project: { name: "Alpha" },
        },
      },
      {
        type: "work" as const,
        startedAt: new Date("2026-03-08T12:00:00.000Z"),
        endedAt: new Date("2026-03-08T12:30:00.000Z"),
        tracking: {
          projectId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          project: { name: "Beta" },
        },
      },
      {
        type: "pause" as const,
        startedAt: new Date("2026-03-08T13:00:00.000Z"),
        endedAt: new Date("2026-03-08T13:10:00.000Z"),
        tracking: {
          projectId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
          project: { name: "Gamma" },
        },
      },
    ]);
    const service = new StatisticsService({
      trackingInterval: { findMany },
    } as never);

    const result = await service.day(userId, from, to);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          AND: [
            { endedAt: { not: null } },
            { startedAt: { lte: to } },
            { endedAt: { gte: from } },
            { tracking: { userId } },
          ],
        },
        orderBy: { startedAt: "asc" },
      }),
    );
    expect(result.workDurationMs).toBe(3_600_000 + 1_800_000);
    expect(result.pauseDurationMs).toBe(900_000 + 600_000);
    expect(result.projects).toEqual([
      {
        projectId: asProjectId("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"),
        projectName: "Alpha",
        workDurationMs: 3_600_000,
        pauseDurationMs: 900_000,
        segments: [
          { type: "work", durationMs: 3_600_000 },
          { type: "pause", durationMs: 900_000 },
        ],
      },
      {
        projectId: asProjectId("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"),
        projectName: "Beta",
        workDurationMs: 1_800_000,
        pauseDurationMs: 0,
        segments: [{ type: "work", durationMs: 1_800_000 }],
      },
      {
        projectId: asProjectId("cccccccc-cccc-4ccc-8ccc-cccccccccccc"),
        projectName: "Gamma",
        workDurationMs: 0,
        pauseDurationMs: 600_000,
        segments: [{ type: "pause", durationMs: 600_000 }],
      },
    ]);
  });

  it("counts only the part of each interval inside [from, to]", async () => {
    const row = (
      type: "work" | "pause",
      startedAt: string,
      endedAt: string,
    ) => ({
      type,
      startedAt: new Date(startedAt),
      endedAt: new Date(endedAt),
      tracking: {
        projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        project: { name: "Alpha" },
      },
    });
    const findMany = jest.fn(async () => [
      row("work", "2026-03-07T23:00:00.000Z", "2026-03-08T01:00:00.000Z"),
      row("pause", "2026-03-08T23:30:00.000Z", "2026-03-09T00:30:00.000Z"),
      // kończy się na `from` — poza dobą
      row("work", "2026-03-07T22:00:00.000Z", "2026-03-08T00:00:00.000Z"),
    ]);
    const service = new StatisticsService({
      trackingInterval: { findMany },
    } as never);

    const result = await service.day(userId, from, to);

    expect(result.workDurationMs).toBe(3_600_000);
    expect(result.pauseDurationMs).toBe(1_800_000);
    expect(result.projects).toEqual([
      {
        projectId: asProjectId("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"),
        projectName: "Alpha",
        workDurationMs: 3_600_000,
        pauseDurationMs: 1_800_000,
        segments: [
          { type: "work", durationMs: 3_600_000 },
          { type: "pause", durationMs: 1_800_000 },
        ],
      },
    ]);
  });

  it("rejects from > to", async () => {
    const service = new StatisticsService({
      trackingInterval: { findMany: jest.fn() },
    } as never);
    await expect(service.day(userId, to, from)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});

describe("StatisticsService.summary", () => {
  it("sums all closed intervals without per-project pause/segments", async () => {
    const findMany = jest.fn(async () => [
      {
        type: "work" as const,
        startedAt: new Date("2026-01-01T10:00:00.000Z"),
        endedAt: new Date("2026-01-01T11:00:00.000Z"),
        tracking: {
          projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          project: { name: "Alpha" },
        },
      },
      {
        type: "pause" as const,
        startedAt: new Date("2026-02-01T11:00:00.000Z"),
        endedAt: new Date("2026-02-01T11:30:00.000Z"),
        tracking: {
          projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          project: { name: "Alpha" },
        },
      },
    ]);
    const service = new StatisticsService({
      trackingInterval: { findMany },
    } as never);

    const result = await service.summary(userId);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          endedAt: { not: null },
          tracking: { userId },
        },
      }),
    );
    expect(result.workDurationMs).toBe(3_600_000);
    expect(result.pauseDurationMs).toBe(1_800_000);
    expect(result.projects).toEqual([
      {
        projectId: asProjectId("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"),
        projectName: "Alpha",
        workDurationMs: 3_600_000,
      },
    ]);
    expect(result.projects[0]).not.toHaveProperty("pauseDurationMs");
    expect(result.projects[0]).not.toHaveProperty("segments");
  });

  it("returns zeros when user has no closed intervals", async () => {
    const findMany = jest.fn(async () => []);
    const service = new StatisticsService({
      trackingInterval: { findMany },
    } as never);
    await expect(service.summary(userId)).resolves.toEqual({
      workDurationMs: 0,
      pauseDurationMs: 0,
      projects: [],
    });
  });

  it("filters by projectId in where and aggregates only matches", async () => {
    const projectId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const findMany = jest.fn(async () => [
      {
        type: "work" as const,
        startedAt: new Date("2026-01-01T10:00:00.000Z"),
        endedAt: new Date("2026-01-01T11:00:00.000Z"),
        tracking: {
          projectId,
          project: { name: "Alpha" },
        },
      },
    ]);
    const service = new StatisticsService({
      trackingInterval: { findMany },
    } as never);

    const result = await service.summary(userId, { projectId });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          endedAt: { not: null },
          tracking: { userId, projectId },
        }),
      }),
    );
    expect(result.workDurationMs).toBe(3_600_000);
    expect(result.projects).toHaveLength(1);
  });

  it("filters by type pause → only pause totals; projects empty without work", async () => {
    const findMany = jest.fn(async () => [
      {
        type: "pause" as const,
        startedAt: new Date("2026-01-01T11:00:00.000Z"),
        endedAt: new Date("2026-01-01T11:30:00.000Z"),
        tracking: {
          projectId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          project: { name: "Alpha" },
        },
      },
    ]);
    const service = new StatisticsService({
      trackingInterval: { findMany },
    } as never);

    const result = await service.summary(userId, { type: "pause" });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          type: "pause",
          tracking: { userId },
        }),
      }),
    );
    expect(result.workDurationMs).toBe(0);
    expect(result.pauseDurationMs).toBe(1_800_000);
    expect(result.projects).toEqual([]);
  });

  it("filters by from/to on startedAt gte/lte", async () => {
    const fromDate = new Date("2026-03-01T00:00:00.000Z");
    const toDate = new Date("2026-03-31T23:59:59.999Z");
    const findMany = jest.fn(async () => []);
    const service = new StatisticsService({
      trackingInterval: { findMany },
    } as never);

    await service.summary(userId, { from: fromDate, to: toDate });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          startedAt: { gte: fromDate, lte: toDate },
          tracking: { userId },
        }),
      }),
    );
  });
});

const projectA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const projectB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const trackingClosed = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const trackingOpen = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const taskA = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
const employerA = "ffffffff-ffff-4fff-8fff-ffffffffffff";

function statsRow(input: {
  type: "work" | "pause";
  startedAt: string;
  endedAt: string | null;
  taskId?: string | null;
  trackingId?: string;
  stoppedAt?: string | null;
  projectId?: string;
  projectName?: string;
  employerKind?: "clients" | "own" | "none";
  isSynced?: boolean;
  hasSheet?: boolean;
}): Record<string, unknown> {
  const projectId = input.projectId ?? projectA;
  const taskId = input.taskId === undefined ? taskA : input.taskId;
  const employerKind = input.employerKind ?? "clients";
  const employer =
    employerKind === "none"
      ? null
      : {
          id: employerA,
          name: employerKind === "own" ? "self" : "Emp",
          isSystem: employerKind === "own",
        };
  return {
    type: input.type,
    startedAt: new Date(input.startedAt),
    endedAt: input.endedAt == null ? null : new Date(input.endedAt),
    taskId,
    task:
      taskId == null ? null : { id: taskId, taskName: "Alpha task", projectId },
    tracking: {
      id: input.trackingId ?? trackingClosed,
      startedAt: new Date(input.startedAt),
      stoppedAt:
        input.stoppedAt === undefined
          ? new Date("2026-03-08T11:00:00.000Z")
          : input.stoppedAt == null
            ? null
            : new Date(input.stoppedAt),
      isSynced: input.isSynced ?? false,
      projectId,
      project: {
        name: input.projectName ?? "Alpha",
        deletedAt: null,
        employerId: employer == null ? null : employerA,
        employer,
        sheet: input.hasSheet === true ? { id: "sheet" } : null,
      },
    },
  };
}

function statsPrisma(rows: Record<string, unknown>[]): {
  trackingInterval: { findMany: ReturnType<typeof jest.fn> };
  project: { findMany: ReturnType<typeof jest.fn> };
} {
  return {
    trackingInterval: { findMany: jest.fn(async () => rows) },
    project: { findMany: jest.fn(async () => []) },
  };
}

describe("StatisticsService.stats", () => {
  it("sums only closed intervals and queries endedAt + stopped sessions", async () => {
    const prisma = statsPrisma([
      statsRow({
        type: "work",
        startedAt: "2026-03-08T10:00:00.000Z",
        endedAt: "2026-03-08T11:00:00.000Z",
      }),
      statsRow({
        type: "work",
        startedAt: "2026-03-08T12:00:00.000Z",
        endedAt: null,
        trackingId: trackingOpen,
        stoppedAt: null,
        taskId: null,
      }),
    ]);
    const service = new StatisticsService(prisma as never);

    const result = await service.stats(userId);

    expect(prisma.trackingInterval.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          endedAt: { not: null },
          tracking: { userId, stoppedAt: { not: null } },
        },
      }),
    );
    expect(result.kpi.workDurationMs).toBe(3_600_000);
    expect(result.forWhom.daily).toHaveLength(1);
    expect(
      Object.prototype.hasOwnProperty.call(result.kpi, "pauseDurationMs"),
    ).toBe(false);
    expect(result.comparison).toBeNull();
    expect(result.settlement.noSheetSessionCount).toBe(1);
    expect(Object.prototype.hasOwnProperty.call(result, "switching")).toBe(
      false,
    );
  });

  it("clips overlapping interval to the query range", async () => {
    const prisma = statsPrisma([
      statsRow({
        type: "work",
        startedAt: "2026-03-08T10:00:00.000Z",
        endedAt: "2026-03-08T12:00:00.000Z",
        stoppedAt: "2026-03-08T12:00:00.000Z",
      }),
    ]);
    const service = new StatisticsService(prisma as never);

    const result = await service.stats(userId, {
      from: new Date("2026-03-08T11:00:00.000Z"),
      to: new Date("2026-03-08T13:00:00.000Z"),
    });

    expect(result.kpi.workDurationMs).toBe(3_600_000);
    expect(result.comparison).not.toBeNull();
  });

  it("splits work across Warsaw midnight into two calendar days", async () => {
    const prisma = statsPrisma([
      statsRow({
        type: "work",
        startedAt: "2026-03-29T21:30:00.000Z",
        endedAt: "2026-03-29T23:30:00.000Z",
        stoppedAt: "2026-03-29T23:30:00.000Z",
      }),
    ]);
    const service = new StatisticsService(prisma as never);

    const result = await service.stats(userId);

    expect(result.kpi.workDayCount).toBe(2);
    expect(result.calendar.map((d) => d.ymd)).toEqual([
      "2026-03-29",
      "2026-03-30",
    ]);
  });

  it("spreads heatmap work across Warsaw hours of the span", async () => {
    const prisma = statsPrisma([
      statsRow({
        type: "work",
        startedAt: "2026-03-08T10:30:00.000Z",
        endedAt: "2026-03-08T12:15:00.000Z",
        stoppedAt: "2026-03-08T12:15:00.000Z",
      }),
    ]);
    const service = new StatisticsService(prisma as never);

    const result = await service.stats(userId);
    const hours = new Set(result.heatmap.map((c) => c.hour));
    const total = result.heatmap.reduce((n, c) => n + c.workDurationMs, 0);

    expect(hours.size).toBeGreaterThanOrEqual(2);
    expect(total).toBe(105 * 60_000);
  });

  it("spreads day hours across Warsaw hours for work and pause", async () => {
    const prisma = statsPrisma([
      statsRow({
        type: "work",
        startedAt: "2026-03-08T10:30:00.000Z",
        endedAt: "2026-03-08T12:15:00.000Z",
        stoppedAt: "2026-03-08T12:15:00.000Z",
      }),
      statsRow({
        type: "pause",
        startedAt: "2026-03-08T12:15:00.000Z",
        endedAt: "2026-03-08T12:45:00.000Z",
        stoppedAt: "2026-03-08T12:45:00.000Z",
      }),
    ]);
    const service = new StatisticsService(prisma as never);

    const result = await service.stats(userId);
    const day = result.dayHours.find((d) => d.ymd === "2026-03-08");
    expect(day).toBeDefined();
    expect(day?.hours).toHaveLength(24);
    expect(day?.hours.map((c) => c.hour)).toEqual(
      Array.from({ length: 24 }, (_, hour) => hour),
    );
    const workTotal =
      day?.hours.reduce((n, c) => n + c.workDurationMs, 0) ?? 0;
    const pauseTotal =
      day?.hours.reduce((n, c) => n + c.pauseDurationMs, 0) ?? 0;
    expect(workTotal).toBe(105 * 60_000);
    expect(pauseTotal).toBe(30 * 60_000);
    expect(
      (day?.hours.filter((c) => c.workDurationMs > 0).length ?? 0) >= 2,
    ).toBe(true);
  });

  it("keeps heatmap names and splits day hours across Warsaw midnight", async () => {
    const prisma = statsPrisma([
      statsRow({
        type: "work",
        startedAt: "2026-03-29T21:30:00.000Z",
        endedAt: "2026-03-29T23:30:00.000Z",
        stoppedAt: "2026-03-29T23:30:00.000Z",
      }),
    ]);
    const service = new StatisticsService(prisma as never);

    const result = await service.stats(userId);

    expect(result.calendar.map((d) => d.ymd)).toEqual([
      "2026-03-29",
      "2026-03-30",
    ]);
    expect(result.dayHours.map((d) => d.ymd)).toEqual([
      "2026-03-29",
      "2026-03-30",
    ]);
    expect(Array.isArray(result.heatmap)).toBe(true);
  });

  it("splits employer buckets into clients, own, and none", async () => {
    const prisma = statsPrisma([
      statsRow({
        type: "work",
        startedAt: "2026-03-08T10:00:00.000Z",
        endedAt: "2026-03-08T11:00:00.000Z",
        employerKind: "clients",
      }),
      statsRow({
        type: "work",
        startedAt: "2026-03-08T11:00:00.000Z",
        endedAt: "2026-03-08T11:30:00.000Z",
        trackingId: trackingOpen,
        employerKind: "own",
        projectId: projectB,
        projectName: "Own",
      }),
      statsRow({
        type: "work",
        startedAt: "2026-03-08T12:00:00.000Z",
        endedAt: "2026-03-08T12:15:00.000Z",
        trackingId: "12121212-1212-4121-8121-121212121212",
        employerKind: "none",
        projectId: "13131313-1313-4131-8131-131313131313",
        projectName: "None",
      }),
    ]);
    const service = new StatisticsService(prisma as never);

    const result = await service.stats(userId);

    expect(
      Object.prototype.hasOwnProperty.call(result.kpi, "clientsWorkDurationMs"),
    ).toBe(false);
    expect(result.forWhom.daily).toHaveLength(1);
    expect(result.forWhom.daily[0]?.clientsWorkDurationMs).toBe(3_600_000);
    expect(result.forWhom.daily[0]?.ownWorkDurationMs).toBe(1_800_000);
    expect(result.forWhom.daily[0]?.noEmployerWorkDurationMs).toBe(900_000);
  });

  it("narrows KPI by projectId", async () => {
    const prisma = statsPrisma([
      statsRow({
        type: "work",
        startedAt: "2026-03-08T10:00:00.000Z",
        endedAt: "2026-03-08T11:00:00.000Z",
        projectId: projectA,
      }),
      statsRow({
        type: "work",
        startedAt: "2026-03-08T12:00:00.000Z",
        endedAt: "2026-03-08T12:30:00.000Z",
        projectId: projectB,
        projectName: "Beta",
        trackingId: trackingOpen,
      }),
    ]);
    const service = new StatisticsService(prisma as never);

    const result = await service.stats(userId, { projectId: projectA });

    expect(result.kpi.workDurationMs).toBe(3_600_000);
  });

  it("keeps only intervals without task when noTask=true", async () => {
    const prisma = statsPrisma([
      statsRow({
        type: "work",
        startedAt: "2026-03-08T10:00:00.000Z",
        endedAt: "2026-03-08T11:00:00.000Z",
        taskId: taskA,
      }),
      statsRow({
        type: "work",
        startedAt: "2026-03-08T12:00:00.000Z",
        endedAt: "2026-03-08T12:30:00.000Z",
        taskId: null,
        trackingId: trackingOpen,
      }),
    ]);
    const service = new StatisticsService(prisma as never);

    const result = await service.stats(userId, { noTask: true });

    expect(result.kpi.workDurationMs).toBe(1_800_000);
    expect(result.kpi.noTaskWorkDurationMs).toBe(1_800_000);
  });

  it("keeps general groups independent of projectId filter", async () => {
    const prisma = statsPrisma([
      statsRow({
        type: "work",
        startedAt: "2026-03-08T10:00:00.000Z",
        endedAt: "2026-03-08T11:00:00.000Z",
        projectId: projectA,
      }),
      statsRow({
        type: "work",
        startedAt: "2026-03-08T12:00:00.000Z",
        endedAt: "2026-03-08T12:30:00.000Z",
        projectId: projectB,
        projectName: "Beta",
        trackingId: trackingOpen,
      }),
    ]);
    prisma.project.findMany.mockResolvedValue([
      {
        id: projectA,
        name: "Alpha",
        deletedAt: null,
        employerId: employerA,
        employer: { id: employerA, name: "Emp", isSystem: false },
      },
    ]);
    const service = new StatisticsService(prisma as never);

    const unfiltered = await service.stats(userId);
    const filtered = await service.stats(userId, { projectId: projectA });

    expect(filtered.kpi.workDurationMs).toBe(3_600_000);
    expect(unfiltered.kpi.workDurationMs).toBe(5_400_000);
    expect(filtered.general).toEqual(unfiltered.general);
    expect(filtered.general.employerProjectCounts[0]?.projectCount).toBe(1);
    expect(filtered.general.projectHours).toHaveLength(2);
  });

  it("counts settlement from sheet presence and isSynced", async () => {
    const prisma = statsPrisma([
      statsRow({
        type: "work",
        startedAt: "2026-03-08T10:00:00.000Z",
        endedAt: "2026-03-08T11:00:00.000Z",
        hasSheet: true,
        isSynced: true,
      }),
      statsRow({
        type: "work",
        startedAt: "2026-03-08T12:00:00.000Z",
        endedAt: "2026-03-08T12:30:00.000Z",
        trackingId: trackingOpen,
        hasSheet: true,
        isSynced: false,
      }),
      statsRow({
        type: "work",
        startedAt: "2026-03-08T13:00:00.000Z",
        endedAt: "2026-03-08T13:15:00.000Z",
        trackingId: "12121212-1212-4121-8121-121212121212",
        projectId: projectB,
        projectName: "Beta",
        hasSheet: false,
      }),
    ]);
    const service = new StatisticsService(prisma as never);

    const result = await service.stats(userId);

    expect(result.settlement.syncedSessionCount).toBe(1);
    expect(result.settlement.pendingSessionCount).toBe(1);
    expect(result.settlement.noSheetSessionCount).toBe(1);
  });
});
