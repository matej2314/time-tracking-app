import { jest } from "@jest/globals";
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { asProjectId, asUserId } from "@time-tracking/shared";
import { TrackingService } from "./tracking.service";

const userId = asUserId("user-1");
const projectId = asProjectId("proj-1");

type IntervalRow = {
  id: string;
  trackingId: string;
  type: "work" | "pause";
  startedAt: Date;
  endedAt: Date | null;
  taskId: string | null;
};

type TrackingRow = {
  id: string;
  userId: string;
  projectId: string;
  startedAt: Date;
  stoppedAt: Date | null;
  isSynced: boolean;
  intervals: IntervalRow[];
};

function createHarness() {
  const trackings: TrackingRow[] = [];
  let idSeq = 1;
  const nextId = (): string =>
    `00000000-0000-4000-8000-${String(idSeq++).padStart(12, "0")}`;

  const tasks = new Map<
    string,
    { id: string; projectId: string; deletedAt: Date | null }
  >([
    ["task-1", { id: "task-1", projectId: "proj-1", deletedAt: null }],
    [
      "task-deleted",
      { id: "task-deleted", projectId: "proj-1", deletedAt: new Date() },
    ],
    [
      "task-foreign",
      { id: "task-foreign", projectId: "other-proj", deletedAt: null },
    ],
  ]);
  let projectDeletedAt: Date | null = null;

  const prisma = {
    project: {
      findFirst: jest.fn(
        async ({
          where,
        }: {
          where: { id: string; userId: string; deletedAt?: null };
        }) => {
          if (where.id === "proj-1" && where.userId === "user-1") {
            if (where.deletedAt === null && projectDeletedAt !== null) {
              return null;
            }
            return {
              id: "proj-1",
              userId: "user-1",
              deletedAt: projectDeletedAt,
            };
          }
          return null;
        },
      ),
    },
    task: {
      findFirst: jest.fn(
        async ({
          where,
        }: {
          where: { id: string; projectId: string; deletedAt: null };
        }) => {
          const row = tasks.get(where.id);
          if (
            !row ||
            row.projectId !== where.projectId ||
            row.deletedAt !== null
          ) {
            return null;
          }
          return row;
        },
      ),
    },
    tracking: {
      findFirst: jest.fn(
        async ({ where }: { where: { userId: string; stoppedAt: null } }) =>
          trackings.find(
            (t) => t.userId === where.userId && t.stoppedAt === null,
          ) ?? null,
      ),
      create: jest.fn(
        async ({
          data,
        }: {
          data: {
            userId: string;
            projectId: string;
            startedAt: Date;
            stoppedAt?: Date | null;
            isSynced?: boolean;
            intervals: {
              create: Array<{
                startedAt: Date;
                endedAt?: Date | null;
                type: "work" | "pause";
                taskId?: string | null;
              }>;
            };
          };
        }) => {
          const id = nextId();
          const row: TrackingRow = {
            id,
            userId: data.userId,
            projectId: data.projectId,
            startedAt: data.startedAt,
            stoppedAt: data.stoppedAt ?? null,
            isSynced: data.isSynced ?? false,
            intervals: data.intervals.create.map((i) => ({
              id: nextId(),
              trackingId: id,
              type: i.type,
              startedAt: i.startedAt,
              endedAt: i.endedAt ?? null,
              taskId: i.taskId ?? null,
            })),
          };
          trackings.push(row);
          return row;
        },
      ),
      findUniqueOrThrow: jest.fn(
        async ({ where }: { where: { id: string } }) => {
          const found = trackings.find((t) => t.id === where.id);
          if (!found) throw new Error("not found");
          return found;
        },
      ),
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
    trackingInterval: {
      findFirst: jest.fn(
        async ({
          where,
        }: {
          where: {
            tracking: { userId: string };
            startedAt: { lt: Date };
            OR: Array<{ endedAt: null } | { endedAt: { gt: Date } }>;
          };
        }) => {
          const startLt = where.startedAt.lt;
          const endedAtGt = where.OR.find(
            (clause): clause is { endedAt: { gt: Date } } =>
              "endedAt" in clause &&
              typeof clause.endedAt === "object" &&
              clause.endedAt !== null &&
              "gt" in clause.endedAt,
          )?.endedAt.gt;
          for (const t of trackings) {
            if (t.userId !== where.tracking.userId) continue;
            for (const i of t.intervals) {
              if (!(i.startedAt < startLt)) continue;
              if (i.endedAt === null) return i;
              if (endedAtGt !== undefined && i.endedAt > endedAtGt) return i;
            }
          }
          return null;
        },
      ),
      update: jest.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: { endedAt: Date };
        }) => {
          for (const t of trackings) {
            const interval = t.intervals.find((i) => i.id === where.id);
            if (interval) {
              interval.endedAt = data.endedAt;
              return interval;
            }
          }
          throw new Error("interval not found");
        },
      ),
      create: jest.fn(
        async ({
          data,
        }: {
          data: {
            trackingId: string;
            startedAt: Date;
            type: "work" | "pause";
            taskId?: string | null;
          };
        }) => {
          const row = trackings.find((t) => t.id === data.trackingId);
          if (!row) throw new Error("tracking not found");
          const interval: IntervalRow = {
            id: nextId(),
            trackingId: data.trackingId,
            type: data.type,
            startedAt: data.startedAt,
            endedAt: null,
            taskId: data.taskId ?? null,
          };
          row.intervals.push(interval);
          return interval;
        },
      ),
    },
    $transaction: jest.fn(async (fn: (tx: typeof prisma) => Promise<void>) =>
      fn(prisma),
    ),
  };

  const enqueued: string[] = [];
  const queue = {
    enqueueSheetsSync: jest.fn(async (trackingId: string) => {
      enqueued.push(trackingId);
      return `job-${enqueued.length}`;
    }),
  };

  const published: Array<{ userId: string; event: unknown }> = [];
  const dayFeed = {
    publish: jest.fn((uid: string, event: unknown) => {
      published.push({ userId: uid, event });
    }),
  };

  // findUnique na trackingInterval — potrzebne do publishClosedInterval
  prisma.trackingInterval.findUnique = jest.fn(
    async ({ where }: { where: { id: string } }) => {
      for (const t of trackings) {
        const interval = t.intervals.find((i) => i.id === where.id);
        if (!interval) continue;
        return {
          ...interval,
          task: interval.taskId ? { taskName: "Demo task" } : null,
          tracking: {
            userId: t.userId,
            projectId: t.projectId,
            project: {
              name: "Demo",
              employerId: "emp-1",
              employer: { name: "Acme" },
            },
          },
        };
      }
      return null;
    },
  );

  const service = new TrackingService(
    prisma as never,
    queue as never,
    dayFeed as never,
  );
  return {
    service,
    prisma,
    trackings,
    enqueued,
    published,
    dayFeed,
    setProjectDeletedAt: (value: Date | null) => {
      projectDeletedAt = value;
    },
  };
}

describe("tracking_start_creates_tracking_and_open_interval", () => {
  it("creates tracking with one open work interval", async () => {
    const { service, trackings } = createHarness();
    const session = await service.start(userId, projectId);
    expect(session.status).toBe("running");
    expect(trackings).toHaveLength(1);
    expect(trackings[0]?.intervals).toHaveLength(1);
    expect(trackings[0]?.intervals[0]?.type).toBe("work");
    expect(trackings[0]?.intervals[0]?.endedAt).toBeNull();
    expect(trackings[0]?.intervals[0]?.taskId).toBeNull();
  });
});

describe("tracking_start_with_taskId", () => {
  it("stores taskId on the first work interval", async () => {
    const { service, trackings } = createHarness();
    await service.start(userId, projectId, "task-1" as never);
    expect(trackings[0]?.intervals[0]?.taskId).toBe("task-1");
  });

  it("rejects unknown task", async () => {
    const { service } = createHarness();
    await expect(
      service.start(userId, projectId, "missing" as never),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe("tracking_start_rejects_soft_deleted_project", () => {
  it("returns 404 when project is soft-deleted", async () => {
    const { service, setProjectDeletedAt } = createHarness();
    setProjectDeletedAt(new Date());
    await expect(service.start(userId, projectId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

describe("tracking_resume_inherits_taskId", () => {
  it("copies taskId from last closed work interval", async () => {
    const { service, trackings } = createHarness();
    await service.start(userId, projectId, "task-1" as never);
    await service.pause(userId);
    await service.resume(userId);
    const workIntervals = trackings[0]?.intervals.filter(
      (i) => i.type === "work",
    );
    expect(workIntervals?.[0]?.taskId).toBe("task-1");
    expect(workIntervals?.[1]?.taskId).toBe("task-1");
  });
});

describe("tracking_pause_closes_work_and_opens_pause", () => {
  it("closes open work and opens pause", async () => {
    const { service, trackings, published } = createHarness();
    await service.start(userId, projectId);
    const paused = await service.pause(userId);
    expect(paused.status).toBe("paused");
    expect(trackings[0]?.intervals).toHaveLength(2);
    expect(trackings[0]?.intervals[0]?.type).toBe("work");
    expect(trackings[0]?.intervals[0]?.endedAt).not.toBeNull();
    expect(trackings[0]?.intervals[1]?.type).toBe("pause");
    expect(trackings[0]?.intervals[1]?.endedAt).toBeNull();
    expect(published).toHaveLength(1);
    expect((published[0]?.event as { op: string }).op).toBe("upsert");
  });
});

describe("tracking_resume_closes_pause_and_opens_work", () => {
  it("closes pause and opens new work interval", async () => {
    const { service, trackings, published } = createHarness();
    await service.start(userId, projectId);
    await service.pause(userId);
    expect(published).toHaveLength(1);
    const resumed = await service.resume(userId);
    expect(resumed.status).toBe("running");
    expect(trackings[0]?.intervals).toHaveLength(3);
    expect(trackings[0]?.intervals[1]?.type).toBe("pause");
    expect(trackings[0]?.intervals[1]?.endedAt).not.toBeNull();
    expect(trackings[0]?.intervals[2]?.type).toBe("work");
    expect(trackings[0]?.intervals[2]?.endedAt).toBeNull();
    expect(published).toHaveLength(2);
    expect((published[1]?.event as { op: string }).op).toBe("upsert");
  });
});

describe("tracking_stop_closes_interval_and_sets_stopped_at", () => {
  it("stops and sets stoppedAt", async () => {
    const { service, trackings } = createHarness();
    await service.start(userId, projectId);
    const stopped = await service.stop(userId);
    expect(stopped.status).toBe("stopped");
    expect(trackings[0]?.stoppedAt).not.toBeNull();
    expect(trackings[0]?.isSynced).toBe(false);
    expect(trackings[0]?.intervals.every((i) => i.endedAt !== null)).toBe(true);
  });
});

describe("tracking_stop_enqueues_sheets_sync_job", () => {
  it("enqueues sync after stop", async () => {
    const { service, enqueued, trackings } = createHarness();
    await service.start(userId, projectId);
    await service.stop(userId);
    expect(enqueued).toEqual([trackings[0]?.id]);
  });
});

describe("tracking_stop_publishes_day_feed_upsert", () => {
  it("publishes closed interval upsert after stop", async () => {
    const { service, published, trackings } = createHarness();
    await service.start(userId, projectId);
    await service.stop(userId);
    expect(published).toHaveLength(1);
    expect(published[0]?.userId).toBe(userId);
    const event = published[0]?.event as {
      op: string;
      interval: { id: string; endedAt: string };
    };
    expect(event.op).toBe("upsert");
    expect(event.interval.id).toBe(trackings[0]?.intervals[0]?.id);
    expect(event.interval.endedAt).toBeTruthy();
  });
});

describe("tracking_start_second_active_session_returns_403", () => {
  it("rejects second start with ACTIVE_SESSION_EXISTS", async () => {
    const { service } = createHarness();
    await service.start(userId, projectId);
    const err = await service.start(userId, projectId).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ForbiddenException);
    expect((err as ForbiddenException).getResponse()).toMatchObject({
      code: "ACTIVE_SESSION_EXISTS",
    });
  });
});

describe("start_maps_unique_violation_to_403", () => {
  it("maps Prisma P2002 to ForbiddenException with code", async () => {
    const { service, prisma } = createHarness();
    prisma.tracking.findFirst.mockResolvedValueOnce(null);
    prisma.tracking.create.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "6.19.0",
        meta: { target: ["userId"] },
      }),
    );
    const err = await service.start(userId, projectId).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ForbiddenException);
    expect((err as ForbiddenException).getResponse()).toMatchObject({
      code: "ACTIVE_SESSION_EXISTS",
    });
  });
});

describe("tracking_pause_without_running_session_fails", () => {
  it("fails pause without running", async () => {
    const { service } = createHarness();
    await expect(service.pause(userId)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});

describe("tracking_resume_without_paused_session_fails", () => {
  it("fails resume without paused", async () => {
    const { service } = createHarness();
    await service.start(userId, projectId);
    await expect(service.resume(userId)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});

describe("tracking_stop_without_active_session_fails", () => {
  it("fails stop without active", async () => {
    const { service } = createHarness();
    await expect(service.stop(userId)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});

describe("tracking_start_unknown_project_returns_404", () => {
  it("rejects project not owned by user", async () => {
    const { service } = createHarness();
    await expect(
      service.start(
        userId,
        asProjectId("00000000-0000-4000-8000-000000000099"),
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe("tracking_stop_from_paused_enqueues_sync", () => {
  it("stops paused session and enqueues sync", async () => {
    const { service, trackings, enqueued } = createHarness();
    await service.start(userId, projectId);
    await service.pause(userId);
    const stopped = await service.stop(userId);
    expect(stopped.status).toBe("stopped");
    expect(trackings[0]?.stoppedAt).not.toBeNull();
    expect(trackings[0]?.intervals.every((i) => i.endedAt !== null)).toBe(true);
    expect(enqueued).toEqual([trackings[0]?.id]);
  });
});

const dayFrom = new Date("2026-03-09T00:00:00.000Z");
const dayTo = new Date("2026-03-09T23:59:59.999Z");
const manualStarted = new Date("2026-03-09T10:00:00.000Z");
const manualStopped = new Date("2026-03-09T11:00:00.000Z");

describe("tracking_manual_creates_closed_session_and_enqueues_sync", () => {
  it("creates stopped session with one closed work interval and sync", async () => {
    const { service, trackings, enqueued, published } = createHarness();
    const session = await service.manual(userId, {
      projectId,
      startedAt: manualStarted,
      stoppedAt: manualStopped,
      dayFrom,
      dayTo,
    });
    expect(session.status).toBe("stopped");
    expect(trackings).toHaveLength(1);
    expect(trackings[0]?.stoppedAt).toEqual(manualStopped);
    expect(trackings[0]?.intervals).toHaveLength(1);
    expect(trackings[0]?.intervals[0]?.type).toBe("work");
    expect(trackings[0]?.intervals[0]?.endedAt).toEqual(manualStopped);
    expect(enqueued).toEqual([trackings[0]?.id]);
    expect(published).toHaveLength(1);
    expect((published[0]?.event as { op: string }).op).toBe("upsert");
  });
});

describe("tracking_manual_rejects_active_session", () => {
  it("returns 403 ACTIVE_SESSION_EXISTS when active exists", async () => {
    const { service } = createHarness();
    await service.start(userId, projectId);
    const err = await service
      .manual(userId, {
        projectId,
        startedAt: manualStarted,
        stoppedAt: manualStopped,
        dayFrom,
        dayTo,
      })
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ForbiddenException);
    expect((err as ForbiddenException).getResponse()).toMatchObject({
      code: "ACTIVE_SESSION_EXISTS",
    });
  });
});

describe("tracking_manual_rejects_overlap", () => {
  it("returns 400 when interval overlaps existing", async () => {
    const { service } = createHarness();
    await service.manual(userId, {
      projectId,
      startedAt: manualStarted,
      stoppedAt: manualStopped,
      dayFrom,
      dayTo,
    });
    await expect(
      service.manual(userId, {
        projectId,
        startedAt: new Date("2026-03-09T10:30:00.000Z"),
        stoppedAt: new Date("2026-03-09T12:00:00.000Z"),
        dayFrom,
        dayTo,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe("tracking_manual_rejects_outside_day_window", () => {
  it("returns 400 when startedAt/stoppedAt outside from/to", async () => {
    const { service } = createHarness();
    await expect(
      service.manual(userId, {
        projectId,
        startedAt: new Date("2026-03-08T23:00:00.000Z"),
        stoppedAt: manualStopped,
        dayFrom,
        dayTo,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe("tracking_manual_rejects_inverted_day_window", () => {
  it("returns 400 when from is not before to", async () => {
    const { service } = createHarness();
    await expect(
      service.manual(userId, {
        projectId,
        startedAt: manualStarted,
        stoppedAt: manualStopped,
        dayFrom: dayTo,
        dayTo: dayFrom,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe("tracking_manual_rejects_start_not_before_stop", () => {
  it("returns 400 when startedAt >= stoppedAt", async () => {
    const { service } = createHarness();
    await expect(
      service.manual(userId, {
        projectId,
        startedAt: manualStopped,
        stoppedAt: manualStarted,
        dayFrom,
        dayTo,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe("tracking_manual_unknown_project_returns_404", () => {
  it("rejects project not owned by user", async () => {
    const { service } = createHarness();
    await expect(
      service.manual(userId, {
        projectId: asProjectId("00000000-0000-4000-8000-000000000099"),
        startedAt: manualStarted,
        stoppedAt: manualStopped,
        dayFrom,
        dayTo,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe("tracking_manual_stores_taskId", () => {
  it("stores taskId on the closed work interval", async () => {
    const { service, trackings } = createHarness();
    await service.manual(userId, {
      projectId,
      taskId: "task-1" as never,
      startedAt: manualStarted,
      stoppedAt: manualStopped,
      dayFrom,
      dayTo,
    });
    expect(trackings[0]?.intervals[0]?.taskId).toBe("task-1");
  });
});

describe("tracking_manual_rejects_unknown_or_foreign_task", () => {
  it("rejects unknown task", async () => {
    const { service } = createHarness();
    await expect(
      service.manual(userId, {
        projectId,
        taskId: "missing" as never,
        startedAt: manualStarted,
        stoppedAt: manualStopped,
        dayFrom,
        dayTo,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("rejects soft-deleted task", async () => {
    const { service } = createHarness();
    await expect(
      service.manual(userId, {
        projectId,
        taskId: "task-deleted" as never,
        startedAt: manualStarted,
        stoppedAt: manualStopped,
        dayFrom,
        dayTo,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("rejects task from another project", async () => {
    const { service } = createHarness();
    await expect(
      service.manual(userId, {
        projectId,
        taskId: "task-foreign" as never,
        startedAt: manualStarted,
        stoppedAt: manualStopped,
        dayFrom,
        dayTo,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
