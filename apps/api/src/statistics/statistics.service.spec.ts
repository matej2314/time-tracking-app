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
