import { jest } from "@jest/globals";
import {
  asEmployerId,
  asProjectId,
  asTrackingId,
  asTrackingIntervalId,
  asUserId,
} from "@time-tracking/shared";
import { IntervalsService } from "./intervals.service";

const userId = asUserId("11111111-1111-4111-8111-111111111111");

describe("IntervalsService", () => {
  it("filters by type=work and returns branded list items", async () => {
    const startedAt = new Date("2026-01-15T10:00:00.000Z");
    const endedAt = new Date("2026-01-15T11:00:00.000Z");
    const count = jest.fn(async () => 1);
    const findMany = jest.fn(async () => [
      {
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        trackingId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        type: "work" as const,
        startedAt,
        endedAt,
        tracking: {
          projectId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
          project: {
            name: "Demo",
            employerId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
            employer: { name: "Acme", isSystem: false },
          },
        },
      },
    ]);
    const prisma = {
      $transaction: jest.fn(async (ops: Promise<unknown>[]) =>
        Promise.all(ops),
      ),
      trackingInterval: { count, findMany },
    };
    const service = new IntervalsService(prisma as never);

    const result = await service.list(userId, {
      page: 1,
      pageSize: 25,
      type: "work",
    });

    expect(count).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ type: "work" }),
      }),
    );
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      id: asTrackingIntervalId("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"),
      trackingId: asTrackingId("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"),
      projectId: asProjectId("cccccccc-cccc-4ccc-8ccc-cccccccccccc"),
      projectName: "Demo",
      employerId: asEmployerId("dddddddd-dddd-4ddd-8ddd-dddddddddddd"),
      employerName: "Acme",
      type: "work",
      durationMs: 3_600_000,
    });
    expect(result.meta).toEqual({
      page: 1,
      pageSize: 25,
      totalItems: 1,
      totalPages: 1,
    });
  });

  it("meta.totalPages is 0 when totalItems is 0", async () => {
    const prisma = {
      $transaction: jest.fn(async (ops: Promise<unknown>[]) =>
        Promise.all(ops),
      ),
      trackingInterval: {
        count: jest.fn(async () => 0),
        findMany: jest.fn(async () => []),
      },
    };
    const service = new IntervalsService(prisma as never);

    const result = await service.list(userId, { page: 1, pageSize: 10 });

    expect(result.items).toEqual([]);
    expect(result.meta.totalPages).toBe(0);
    expect(result.meta.totalItems).toBe(0);
  });

  it("applies employerId and from/to on tracking.project / startedAt", async () => {
    const employerId = asEmployerId("dddddddd-dddd-4ddd-8ddd-dddddddddddd");
    const from = new Date("2026-01-01T00:00:00.000Z");
    const to = new Date("2026-01-31T23:59:59.000Z");
    const count = jest.fn(async () => 0);
    const findMany = jest.fn(async () => []);
    const prisma = {
      $transaction: jest.fn(async (ops: Promise<unknown>[]) =>
        Promise.all(ops),
      ),
      trackingInterval: { count, findMany },
    };
    const service = new IntervalsService(prisma as never);

    await service.list(userId, {
      page: 1,
      pageSize: 10,
      employerId,
      from,
      to,
    });

    expect(count).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          tracking: expect.objectContaining({
            userId,
            project: { employerId },
          }),
          startedAt: { gte: from, lte: to },
        }),
      }),
    );
  });
});
