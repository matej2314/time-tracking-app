import { Injectable } from "@nestjs/common";
import {
  asEmployerId,
  asProjectId,
  asTrackingId,
  asTrackingIntervalId,
  employerPresentationLabel,
  type EmployerId,
  type ProjectId,
  type TrackingId,
  type TrackingIntervalId,
  type UserId,
} from "@time-tracking/shared";
import type { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { IntervalPageSize } from "./dto/list-intervals-query.dto";

export type IntervalListItem = {
  id: TrackingIntervalId;
  trackingId: TrackingId;
  projectId: ProjectId;
  projectName: string;
  employerId: EmployerId | null;
  employerName: string;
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
  constructor(private readonly prisma: PrismaService) {}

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
        type: row.type,
        startedAt: row.startedAt.toISOString(),
        endedAt: row.endedAt ? row.endedAt.toISOString() : null,
        durationMs: Math.max(0, endMs - row.startedAt.getTime()),
      };
    });

    const totalPages =
      totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);

    return {
      items,
      meta: { page, pageSize, totalItems, totalPages },
    };
  }
}
