import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  asEmployerId,
  asProjectId,
  asTaskId,
  asTrackingId,
  asTrackingIntervalId,
  employerPresentationLabel,
  type EmployerId,
  type ProjectId,
  type TaskId,
  type TrackingId,
  type TrackingIntervalId,
  type UserId,
} from "@time-tracking/shared";
import type { Prisma } from "@prisma/client";
import { DayFeedHub } from "../day-feed/day-feed.hub";
import { PrismaService } from "../prisma/prisma.service";
import { QueueService } from "../queue/queue.service";
import type { IntervalPageSize } from "./dto/list-intervals-query.dto";

export type IntervalListItem = {
  id: TrackingIntervalId;
  trackingId: TrackingId;
  projectId: ProjectId;
  projectName: string;
  employerId: EmployerId | null;
  employerName: string;
  employerIsSystem: boolean;
  taskId: TaskId | null;
  taskName: string | null;
  type: "work" | "pause";
  startedAt: string;
  endedAt: string | null;
  durationMs: number;
};

export type IntervalsListResult = {
  items: IntervalListItem[];
  meta: {
    page: number;
    pageSize: IntervalPageSize;
    totalItems: number;
    totalPages: number;
  };
};

export type ListIntervalsInput = {
  projectId?: ProjectId;
  employerId?: EmployerId;
  type?: "work" | "pause";
  from?: Date;
  to?: Date;
  page: number;
  pageSize: IntervalPageSize;
};

@Injectable()
export class IntervalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: QueueService,
    private readonly dayFeed: DayFeedHub,
  ) {}

  async list(
    userId: UserId,
    input: ListIntervalsInput,
  ): Promise<IntervalsListResult> {
    const where: Prisma.TrackingIntervalWhereInput = {
      tracking: {
        userId,
        ...(input.projectId !== undefined
          ? { projectId: input.projectId }
          : {}),
        ...(input.employerId !== undefined
          ? { project: { employerId: input.employerId } }
          : {}),
      },
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.from !== undefined || input.to !== undefined
        ? {
            startedAt: {
              ...(input.from !== undefined ? { gte: input.from } : {}),
              ...(input.to !== undefined ? { lte: input.to } : {}),
            },
          }
        : {}),
    };

    const page = input.page;
    const pageSize = input.pageSize;
    const [totalItems, rows] = await this.prisma.$transaction([
      this.prisma.trackingInterval.count({ where }),
      this.prisma.trackingInterval.findMany({
        where,
        include: {
          task: true,
          tracking: {
            include: {
              project: { include: { employer: true } },
            },
          },
        },
        orderBy: { startedAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    const now = Date.now();
    const items: IntervalListItem[] = rows.map((row) => {
      const endMs = row.endedAt?.getTime() ?? now;
      return {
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
        endedAt: row.endedAt ? row.endedAt.toISOString() : null,
        durationMs: Math.max(0, endMs - row.startedAt.getTime()),
      };
    });

    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);

    return {
      items,
      meta: { page, pageSize, totalItems, totalPages },
    };
  }

  async remove(userId: UserId, intervalId: TrackingIntervalId): Promise<void> {
    const row = await this.prisma.trackingInterval.findUnique({
      where: { id: intervalId },
      include: {
        tracking: {
          include: {
            intervals: true,
            project: { include: { sheet: true } },
          },
        },
      },
    });
    if (!row || row.tracking.userId !== userId) {
      throw new NotFoundException("Interval not found");
    }
    if (row.endedAt == null) {
      throw new BadRequestException("Cannot delete an open interval");
    }

    const trackingId = row.trackingId;
    const spreadsheetId = row.tracking.project.sheet?.spreadsheetId;
    const remaining = row.tracking.intervals.filter((i) => i.id !== row.id);
    const isLast = remaining.length === 0;

    await this.prisma.$transaction(async (tx) => {
      if (isLast) {
        await tx.tracking.delete({ where: { id: trackingId } });
        return;
      }
      await tx.trackingInterval.delete({ where: { id: row.id } });
      const startedAt = remaining.reduce(
        (min, i) => (i.startedAt < min ? i.startedAt : min),
        remaining[0]!.startedAt,
      );
      const closedEnds = remaining
        .map((i) => i.endedAt)
        .filter((d): d is Date => d != null);
      const stoppedAt =
        row.tracking.stoppedAt == null
          ? null
          : closedEnds.reduce(
              (max, d) => (d > max ? d : max),
              closedEnds[0] ?? row.tracking.stoppedAt,
            );
      await tx.tracking.update({
        where: { id: trackingId },
        data: {
          startedAt,
          stoppedAt,
          ...(row.tracking.stoppedAt != null ? { isSynced: false } : {}),
        },
      });
    });

    try {
      this.dayFeed.publish(userId, {
        op: "remove",
        intervalId: asTrackingIntervalId(row.id),
      });
    } catch {
      // feed nie cofa commit
    }

    if (isLast) {
      if (spreadsheetId) {
        await this.queue.enqueueSheetsDeleteRow(trackingId, spreadsheetId);
      }
      return;
    }
    if (row.tracking.stoppedAt != null && spreadsheetId) {
      await this.queue.enqueueSheetsUpdateRow(trackingId);
    }
  }
}
