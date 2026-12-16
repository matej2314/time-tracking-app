import { jest } from "@jest/globals";
import { BadRequestException, NotFoundException } from "@nestjs/common";
import {
  asEmployerId,
  asProjectId,
  asTrackingId,
  asTrackingIntervalId,
  asUserId,
} from "@time-tracking/shared";
import { IntervalsService } from "./intervals.service";

const userId = asUserId("11111111-1111-4111-8111-111111111111");
const otherUserId = asUserId("22222222-2222-4222-8222-222222222222");

type IntervalRow = {
  id: string;
  trackingId: string;
  type: "work" | "pause";
  startedAt: Date;
  endedAt: Date | null;
};

type TrackingRow = {
  id: string;
  userId: string;
  projectId: string;
  startedAt: Date;
  stoppedAt: Date | null;
  isSynced: boolean;
  intervals: IntervalRow[];
  project: {
    sheet: { spreadsheetId: string } | null;
  };
};

function createRemoveHarness(opts?: {
  spreadsheetId?: string | null;
  intervals?: IntervalRow[];
  ownerId?: string;
  stoppedAt?: Date | null;
}) {
  const trackingId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const intervals: IntervalRow[] = opts?.intervals ?? [
    {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      trackingId,
      type: "work",
      startedAt: new Date("2026-03-09T10:00:00.000Z"),
      endedAt: new Date("2026-03-09T11:00:00.000Z"),
    },
  ];
  const tracking: TrackingRow = {
    id: trackingId,
    userId: opts?.ownerId ?? userId,
    projectId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    startedAt: intervals[0]!.startedAt,
    stoppedAt:
      opts?.stoppedAt === undefined
        ? new Date("2026-03-09T11:00:00.000Z")
        : opts.stoppedAt,
    isSynced: true,
    intervals,
    project: {
      sheet:
        opts?.spreadsheetId === null
          ? null
          : { spreadsheetId: opts?.spreadsheetId ?? "sheet-1" },
    },
  };
  const trackings = [tracking];

  const prisma = {
    trackingInterval: {
      findUnique: jest.fn(async ({ where }: { where: { id: string } }) => {
        const interval = tracking.intervals.find((i) => i.id === where.id);
        if (!interval) return null;
        return { ...interval, tracking };
      }),
      delete: jest.fn(async ({ where }: { where: { id: string } }) => {
        const idx = tracking.intervals.findIndex((i) => i.id === where.id);
        if (idx < 0) throw new Error("not found");
        const [removed] = tracking.intervals.splice(idx, 1);
        return removed;
      }),
    },
    tracking: {
      delete: jest.fn(async ({ where }: { where: { id: string } }) => {
        const idx = trackings.findIndex((t) => t.id === where.id);
        if (idx < 0) throw new Error("not found");
        const [removed] = trackings.splice(idx, 1);
        return removed;
      }),
      update: jest.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<TrackingRow>;
        }) => {
          const row = trackings.find((t) => t.id === where.id);
          if (!row) throw new Error("not found");
          Object.assign(row, data);
          return row;
        },
      ),
    },
    $transaction: jest.fn(async (fn: (tx: typeof prisma) => Promise<void>) =>
      fn(prisma),
    ),
  };

  const deleteRow: Array<{ trackingId: string; spreadsheetId: string }> = [];
  const updateRow: string[] = [];
  const queue = {
    enqueueSheetsDeleteRow: jest.fn(
      async (trackingIdArg: string, spreadsheetId: string) => {
        deleteRow.push({ trackingId: trackingIdArg, spreadsheetId });
        return "job-delete";
      },
    ),
    enqueueSheetsUpdateRow: jest.fn(async (trackingIdArg: string) => {
      updateRow.push(trackingIdArg);
      return "job-update";
    }),
  };

  const published: Array<{ userId: string; event: unknown }> = [];
  const dayFeed = {
    publish: jest.fn((uid: string, event: unknown) => {
      published.push({ userId: uid, event });
    }),
  };

  const service = new IntervalsService(
    prisma as never,
    queue as never,
    dayFeed as never,
  );
  return {
    service,
    prisma,
    trackings,
    tracking,
    deleteRow,
    updateRow,
    published,
  };
}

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
        taskId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
        task: { taskName: "Design" },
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
    const service = new IntervalsService(
      prisma as never,
      {} as never,
      {} as never,
    );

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
      employerIsSystem: false,
      taskId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
      taskName: "Design",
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

  it("maps missing task to null taskId/taskName", async () => {
    const startedAt = new Date("2026-01-15T10:00:00.000Z");
    const endedAt = new Date("2026-01-15T11:00:00.000Z");
    const prisma = {
      $transaction: jest.fn(async (ops: Promise<unknown>[]) =>
        Promise.all(ops),
      ),
      trackingInterval: {
        count: jest.fn(async () => 1),
        findMany: jest.fn(async () => [
          {
            id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            trackingId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            type: "work" as const,
            startedAt,
            endedAt,
            taskId: null,
            task: null,
            tracking: {
              projectId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
              project: {
                name: "Demo",
                employerId: null,
                employer: null,
              },
            },
          },
        ]),
      },
    };
    const service = new IntervalsService(
      prisma as never,
      {} as never,
      {} as never,
    );
    const result = await service.list(userId, { page: 1, pageSize: 25 });
    expect(result.items[0]).toMatchObject({
      taskId: null,
      taskName: null,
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
    const service = new IntervalsService(
      prisma as never,
      {} as never,
      {} as never,
    );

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
    const service = new IntervalsService(
      prisma as never,
      {} as never,
      {} as never,
    );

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

describe("intervals_remove_last_deletes_tracking_and_enqueues_delete_row", () => {
  it("deletes tracking and enqueues delete-row when last interval", async () => {
    const { service, trackings, deleteRow, updateRow, published } =
      createRemoveHarness();
    await service.remove(
      userId,
      asTrackingIntervalId("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"),
    );
    expect(trackings).toHaveLength(0);
    expect(deleteRow).toEqual([
      {
        trackingId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        spreadsheetId: "sheet-1",
      },
    ]);
    expect(updateRow).toEqual([]);
    expect(published).toHaveLength(1);
    expect(published[0]?.event).toEqual({
      op: "remove",
      intervalId: asTrackingIntervalId("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"),
    });
  });
});

describe("intervals_remove_non_last_recalculates_and_enqueues_update_row", () => {
  it("keeps tracking, recalculates bounds, enqueues update-row", async () => {
    const first = {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      trackingId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      type: "work" as const,
      startedAt: new Date("2026-03-09T09:00:00.000Z"),
      endedAt: new Date("2026-03-09T10:00:00.000Z"),
    };
    const second = {
      id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
      trackingId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      type: "work" as const,
      startedAt: new Date("2026-03-09T11:00:00.000Z"),
      endedAt: new Date("2026-03-09T12:00:00.000Z"),
    };
    const { service, trackings, tracking, deleteRow, updateRow } =
      createRemoveHarness({
        intervals: [first, second],
        stoppedAt: second.endedAt,
      });
    await service.remove(userId, asTrackingIntervalId(first.id));
    expect(trackings).toHaveLength(1);
    expect(tracking.intervals).toHaveLength(1);
    expect(tracking.intervals[0]?.id).toBe(second.id);
    expect(tracking.startedAt).toEqual(second.startedAt);
    expect(tracking.stoppedAt).toEqual(second.endedAt);
    expect(tracking.isSynced).toBe(false);
    expect(updateRow).toEqual([tracking.id]);
    expect(deleteRow).toEqual([]);
  });
});

describe("intervals_remove_open_interval_returns_400", () => {
  it("rejects delete when endedAt is null", async () => {
    const open = {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      trackingId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      type: "work" as const,
      startedAt: new Date("2026-03-09T10:00:00.000Z"),
      endedAt: null,
    };
    const { service, trackings, deleteRow, updateRow, published } =
      createRemoveHarness({
        intervals: [open],
        stoppedAt: null,
      });
    await expect(
      service.remove(userId, asTrackingIntervalId(open.id)),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(trackings).toHaveLength(1);
    expect(trackings[0]?.intervals).toHaveLength(1);
    expect(deleteRow).toEqual([]);
    expect(updateRow).toEqual([]);
    expect(published).toEqual([]);
  });
});

describe("intervals_remove_foreign_returns_404", () => {
  it("rejects interval owned by another user", async () => {
    const { service } = createRemoveHarness({ ownerId: otherUserId });
    await expect(
      service.remove(
        userId,
        asTrackingIntervalId("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"),
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe("intervals_remove_without_sheet_skips_enqueue", () => {
  it("deletes DB row without enqueue when project has no sheet", async () => {
    const { service, trackings, deleteRow, updateRow } = createRemoveHarness({
      spreadsheetId: null,
    });
    await service.remove(
      userId,
      asTrackingIntervalId("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"),
    );
    expect(trackings).toHaveLength(0);
    expect(deleteRow).toEqual([]);
    expect(updateRow).toEqual([]);
  });
});
