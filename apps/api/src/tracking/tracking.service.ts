import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import {
  assertSessionTransition,
  asEmployerId,
  asProjectId,
  asTaskId,
  asTrackingId,
  asTrackingIntervalId,
  employerPresentationLabel,
  type DayFeedInterval,
  type ProjectId,
  type SessionStatus,
  type TaskId,
  type TrackingSession,
  type UserId,
} from "@time-tracking/shared";
import type { Tracking, TrackingInterval } from "@time-tracking/db";
import { DayFeedHub } from "../day-feed/day-feed.hub";
import { PrismaService } from "../prisma/prisma.service";
import { QueueService } from "../queue/queue.service";

type TrackingWithIntervals = Tracking & { intervals: TrackingInterval[] };

@Injectable()
export class TrackingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: QueueService,
    private readonly dayFeed: DayFeedHub,
  ) {}

  async start(
    userId: UserId,
    projectId: ProjectId,
    taskId?: TaskId,
  ): Promise<TrackingSession> {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, userId, deletedAt: null },
    });
    if (!project) {
      throw new NotFoundException("Project not found");
    }

    let resolvedTaskId: string | null = null;
    if (taskId !== undefined) {
      const task = await this.prisma.task.findFirst({
        where: { id: taskId, projectId, deletedAt: null },
      });
      if (!task) {
        throw new NotFoundException("Task not found");
      }
      resolvedTaskId = task.id;
    }

    const active = await this.findActiveRaw(userId);
    if (active) {
      throw new ForbiddenException({
        statusCode: 403,
        message: "Active tracking session already exists",
        code: "ACTIVE_SESSION_EXISTS",
      });
    }

    assertSessionTransition(null, "running", "start");
    const now = new Date();
    try {
      const tracking = await this.prisma.tracking.create({
        data: {
          userId,
          projectId,
          startedAt: now,
          intervals: {
            create: [
              { startedAt: now, type: "work", taskId: resolvedTaskId },
            ],
          },
        },
        include: { intervals: true },
      });
      return this.toSession(tracking);
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        throw new ForbiddenException({
          statusCode: 403,
          message: "Active tracking session already exists",
          code: "ACTIVE_SESSION_EXISTS",
        });
      }
      throw err;
    }
  }

  async pause(userId: UserId): Promise<TrackingSession> {
    const active = await this.requireActive(userId);
    const status = this.statusOf(active);
    if (status !== "running") {
      throw new BadRequestException("No running session to pause");
    }
    assertSessionTransition("running", "paused", "pause");
    const open = active.intervals.find(
      (i) => i.endedAt === null && i.type === "work",
    );
    if (!open) {
      throw new BadRequestException("No open interval");
    }
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.trackingInterval.update({
        where: { id: open.id },
        data: { endedAt: now },
      });
      await tx.trackingInterval.create({
        data: { trackingId: active.id, startedAt: now, type: "pause" },
      });
    });
    await this.publishClosedIntervalBestEffort(userId, open.id);
    const updated = await this.getById(active.id);
    return this.toSession(updated);
  }

  async resume(userId: UserId): Promise<TrackingSession> {
    const active = await this.requireActive(userId);
    const status = this.statusOf(active);
    if (status !== "paused") {
      throw new BadRequestException("No paused session to resume");
    }
    assertSessionTransition("paused", "running", "resume");
    const openPause = active.intervals.find(
      (i) => i.endedAt === null && i.type === "pause",
    );
    if (!openPause) {
      throw new BadRequestException("No open pause interval");
    }
    const lastClosedWork = [...active.intervals]
      .filter((i) => i.type === "work" && i.endedAt !== null)
      .sort(
        (a, b) =>
          (b.endedAt?.getTime() ?? 0) - (a.endedAt?.getTime() ?? 0),
      )[0];
    const inheritedTaskId = lastClosedWork?.taskId ?? null;

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.trackingInterval.update({
        where: { id: openPause.id },
        data: { endedAt: now },
      });
      await tx.trackingInterval.create({
        data: {
          trackingId: active.id,
          startedAt: now,
          type: "work",
          taskId: inheritedTaskId,
        },
      });
    });
    await this.publishClosedIntervalBestEffort(userId, openPause.id);
    const updated = await this.getById(active.id);
    return this.toSession(updated);
  }

  async stop(userId: UserId): Promise<TrackingSession> {
    const active = await this.requireActive(userId);
    const status = this.statusOf(active);
    if (status !== "running" && status !== "paused") {
      throw new BadRequestException("No active session to stop");
    }
    assertSessionTransition(status, "stopped", "stop");
    const now = new Date();
    const open = active.intervals.find((i) => i.endedAt === null);
    await this.prisma.$transaction(async (tx) => {
      if (open) {
        await tx.trackingInterval.update({
          where: { id: open.id },
          data: { endedAt: now },
        });
      }
      await tx.tracking.update({
        where: { id: active.id },
        data: { stoppedAt: now, isSynced: false },
      });
    });
    if (open) {
      await this.publishClosedIntervalBestEffort(userId, open.id);
    }
    await this.queue.enqueueSheetsSync(active.id);
    const updated = await this.getById(active.id);
    return this.toSession(updated);
  }

  async manual(
    userId: UserId,
    input: {
      projectId: ProjectId;
      taskId?: TaskId;
      startedAt: Date;
      stoppedAt: Date;
      dayFrom: Date;
      dayTo: Date;
    },
  ): Promise<TrackingSession> {
    const project = await this.prisma.project.findFirst({
      where: { id: input.projectId, userId, deletedAt: null },
    });
    if (!project) {
      throw new NotFoundException("Project not found");
    }

    let resolvedTaskId: string | null = null;
    if (input.taskId !== undefined) {
      const task = await this.prisma.task.findFirst({
        where: {
          id: input.taskId,
          projectId: input.projectId,
          deletedAt: null,
        },
      });
      if (!task) {
        throw new NotFoundException("Task not found");
      }
      resolvedTaskId = task.id;
    }

    const active = await this.findActiveRaw(userId);
    if (active) {
      throw new ForbiddenException({
        statusCode: 403,
        message: "Active tracking session already exists",
        code: "ACTIVE_SESSION_EXISTS",
      });
    }

    if (!(input.startedAt.getTime() < input.stoppedAt.getTime())) {
      throw new BadRequestException("startedAt must be before stoppedAt");
    }
    const fromMs = input.dayFrom.getTime();
    const toMs = input.dayTo.getTime();
    if (Number.isNaN(fromMs) || Number.isNaN(toMs) || !(fromMs < toMs)) {
      throw new BadRequestException("from must be before to");
    }
    const startMs = input.startedAt.getTime();
    const stopMs = input.stoppedAt.getTime();
    if (
      startMs < fromMs ||
      stopMs > toMs ||
      startMs > toMs ||
      stopMs < fromMs
    ) {
      throw new BadRequestException(
        "startedAt/stoppedAt must fall within the local day window",
      );
    }

    const overlap = await this.prisma.trackingInterval.findFirst({
      where: {
        tracking: { userId },
        startedAt: { lt: input.stoppedAt },
        OR: [{ endedAt: null }, { endedAt: { gt: input.startedAt } }],
      },
    });
    if (overlap) {
      throw new BadRequestException("Interval overlaps an existing interval");
    }

    const tracking = await this.prisma.tracking.create({
      data: {
        userId,
        projectId: input.projectId,
        startedAt: input.startedAt,
        stoppedAt: input.stoppedAt,
        isSynced: false,
        intervals: {
          create: [
            {
              type: "work",
              startedAt: input.startedAt,
              endedAt: input.stoppedAt,
              taskId: resolvedTaskId,
            },
          ],
        },
      },
      include: { intervals: true },
    });

    const work = tracking.intervals[0];
    if (work) {
      await this.publishClosedIntervalBestEffort(userId, work.id);
    }
    await this.queue.enqueueSheetsSync(tracking.id);
    return this.toSession(tracking);
  }

  async getActive(userId: UserId): Promise<TrackingSession | null> {
    const active = await this.findActiveRaw(userId);
    return active ? this.toSession(active) : null;
  }

  private async requireActive(userId: UserId): Promise<TrackingWithIntervals> {
    const active = await this.findActiveRaw(userId);
    if (!active) {
      throw new BadRequestException("No active tracking session");
    }
    return active;
  }

  private findActiveRaw(userId: UserId): Promise<TrackingWithIntervals | null> {
    return this.prisma.tracking.findFirst({
      where: { userId, stoppedAt: null },
      include: { intervals: { orderBy: { startedAt: "asc" } } },
    });
  }

  private getById(id: string): Promise<TrackingWithIntervals> {
    return this.prisma.tracking.findUniqueOrThrow({
      where: { id },
      include: { intervals: { orderBy: { startedAt: "asc" } } },
    });
  }

  private statusOf(tracking: TrackingWithIntervals): SessionStatus {
    if (tracking.stoppedAt) {
      return "stopped";
    }
    const open = tracking.intervals.find((i) => i.endedAt === null);
    if (open?.type === "pause") {
      return "paused";
    }
    if (open?.type === "work") {
      return "running";
    }
    return "paused";
  }

  private toSession(tracking: TrackingWithIntervals): TrackingSession {
    const intervals = tracking.intervals.map((i) => ({
      type: i.type,
      startedAt: i.startedAt,
      endedAt: i.endedAt,
    }));
    const base = {
      trackingId: asTrackingId(tracking.id),
      projectId: asProjectId(tracking.projectId),
      startedAt: tracking.startedAt,
      intervals,
    };
    const status = this.statusOf(tracking);
    if (status === "stopped") {
      return {
        status: "stopped",
        ...base,
        stoppedAt: tracking.stoppedAt ?? new Date(),
      };
    }
    if (status === "paused") {
      return { status: "paused", ...base };
    }
    return { status: "running", ...base };
  }

  private async publishClosedIntervalBestEffort(
    userId: UserId,
    intervalId: string,
  ): Promise<void> {
    try {
      await this.publishClosedInterval(userId, intervalId);
    } catch {
      // feed nie cofa commit i nie blokuje enqueue
    }
  }

  private async publishClosedInterval(
    userId: UserId,
    intervalId: string,
  ): Promise<void> {
    const row = await this.prisma.trackingInterval.findUnique({
      where: { id: intervalId },
      include: {
        task: true,
        tracking: {
          include: { project: { include: { employer: true } } },
        },
      },
    });
    if (!row?.endedAt) {
      return;
    }
    if (row.tracking.userId !== userId) {
      return;
    }
    const endedAt = row.endedAt;
    const interval: DayFeedInterval = {
      id: asTrackingIntervalId(row.id),
      trackingId: asTrackingId(row.trackingId),
      projectId: asProjectId(row.tracking.projectId),
      projectName: row.tracking.project.name,
      employerId: row.tracking.project.employerId
        ? asEmployerId(row.tracking.project.employerId)
        : null,
      employerName: employerPresentationLabel(row.tracking.project.employer),
      employerIsSystem: row.tracking.project.employer?.isSystem ?? false,
      taskId: row.taskId ? asTaskId(row.taskId) : null,
      taskName: row.task?.taskName ?? null,
      type: row.type,
      startedAt: row.startedAt.toISOString(),
      endedAt: endedAt.toISOString(),
      durationMs: Math.max(0, endedAt.getTime() - row.startedAt.getTime()),
    };
    this.dayFeed.publish(userId, { op: "upsert", interval });
  }
}
