import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import {
  assertSessionTransition,
  asProjectId,
  asTrackingId,
  type TrackingSession,
} from "@time-tracking/shared";
import type { Tracking, TrackingInterval } from "@time-tracking/db";
import { PrismaService } from "../prisma/prisma.service";
import { QueueService } from "../queue/queue.service";

type TrackingWithIntervals = Tracking & { intervals: TrackingInterval[] };

@Injectable()
export class TrackingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: QueueService,
  ) {}

  async start(userId: string, projectId: string): Promise<TrackingSession> {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, userId },
    });
    if (!project) {
      throw new NotFoundException("Project not found");
    }

    const active = await this.findActiveRaw(userId);
    if (active) {
      throw new ForbiddenException("Active tracking session already exists");
    }

    assertSessionTransition(null, "running", "start");
    const now = new Date();
    try {
      const tracking = await this.prisma.tracking.create({
        data: {
          userId,
          projectId,
          startedAt: now,
          intervals: { create: [{ startedAt: now }] },
        },
        include: { intervals: true },
      });
      return this.toSession(tracking);
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        throw new ForbiddenException("Active tracking session already exists");
      }
      throw err;
    }
  }

  async pause(userId: string): Promise<TrackingSession> {
    const active = await this.requireActive(userId);
    const status = this.statusOf(active);
    if (status !== "running") {
      throw new BadRequestException("No running session to pause");
    }
    assertSessionTransition("running", "paused", "pause");
    const open = active.intervals.find((i) => i.endedAt === null);
    if (!open) {
      throw new BadRequestException("No open interval");
    }
    const now = new Date();
    await this.prisma.trackingInterval.update({
      where: { id: open.id },
      data: { endedAt: now },
    });
    const updated = await this.getById(active.id);
    return this.toSession(updated);
  }

  async resume(userId: string): Promise<TrackingSession> {
    const active = await this.requireActive(userId);
    const status = this.statusOf(active);
    if (status !== "paused") {
      throw new BadRequestException("No paused session to resume");
    }
    assertSessionTransition("paused", "running", "resume");
    const hasOpen = active.intervals.some((i) => i.endedAt === null);
    if (hasOpen) {
      throw new BadRequestException("Session already has an open interval");
    }
    const now = new Date();
    await this.prisma.trackingInterval.create({
      data: { trackingId: active.id, startedAt: now },
    });
    const updated = await this.getById(active.id);
    return this.toSession(updated);
  }

  async stop(userId: string): Promise<TrackingSession> {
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
    await this.queue.enqueueSheetsSync(active.id);
    const updated = await this.getById(active.id);
    return this.toSession(updated);
  }

  async getActive(userId: string): Promise<TrackingSession | null> {
    const active = await this.findActiveRaw(userId);
    return active ? this.toSession(active) : null;
  }

  private async requireActive(userId: string): Promise<TrackingWithIntervals> {
    const active = await this.findActiveRaw(userId);
    if (!active) {
      throw new BadRequestException("No active tracking session");
    }
    return active;
  }

  private findActiveRaw(userId: string): Promise<TrackingWithIntervals | null> {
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

  private statusOf(tracking: TrackingWithIntervals): "running" | "paused" | "stopped" {
    if (tracking.stoppedAt) {
      return "stopped";
    }
    const open = tracking.intervals.some((i) => i.endedAt === null);
    return open ? "running" : "paused";
  }

  private toSession(tracking: TrackingWithIntervals): TrackingSession {
    const intervals = tracking.intervals.map((i) => ({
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
}
