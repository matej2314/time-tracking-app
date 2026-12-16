import { BadRequestException, Injectable } from "@nestjs/common";
import {
  asProjectId,
  type DayStatistics,
  type DayStatisticsProject,
  type DayStatisticsSegment,
  type SummaryStatistics,
  type SummaryStatisticsProject,
  type UserId,
} from "@time-tracking/shared";
import { PrismaService } from "../prisma/prisma.service";

type IntervalAggRow = {
  type: "work" | "pause";
  startedAt: Date;
  endedAt: Date | null;
  tracking: {
    projectId: string;
    project: { name: string };
  };
};

type ProjectDayBucket = {
  projectName: string;
  workDurationMs: number;
  pauseDurationMs: number;
  segments: DayStatisticsSegment[];
};

@Injectable()
export class StatisticsService {
  constructor(private readonly prisma: PrismaService) {}

  async day(userId: UserId, from: Date, to: Date): Promise<DayStatistics> {
    if (!(from.getTime() <= to.getTime())) {
      throw new BadRequestException("`from` must be <= `to`");
    }

    const rows = await this.prisma.trackingInterval.findMany({
      where: {
        AND: [
          { endedAt: { not: null } },
          { startedAt: { lte: to } },
          { endedAt: { gte: from } },
          { tracking: { userId } },
        ],
      },
      include: {
        tracking: {
          include: { project: true },
        },
      },
      orderBy: { startedAt: "asc" },
    });

    return this.aggregateDay(rows);
  }

  async summary(
    userId: UserId,
    input: {
      projectId?: string;
      employerId?: string;
      type?: "work" | "pause";
      from?: Date;
      to?: Date;
    } = {},
  ): Promise<SummaryStatistics> {
    const rows = await this.prisma.trackingInterval.findMany({
      where: {
        endedAt: { not: null },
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
      },
      include: {
        tracking: {
          include: { project: true },
        },
      },
    });

    return this.aggregateSummary(rows);
  }

  private aggregateDay(rows: IntervalAggRow[]): DayStatistics {
    let workDurationMs = 0;
    let pauseDurationMs = 0;
    const byProject = new Map<string, ProjectDayBucket>();

    const closed = rows
      .filter((row): row is IntervalAggRow & { endedAt: Date } => row.endedAt != null)
      .slice()
      .sort((a, b) => a.startedAt.getTime() - b.startedAt.getTime());

    for (const row of closed) {
      const durationMs = Math.max(
        0,
        row.endedAt.getTime() - row.startedAt.getTime(),
      );
      const projectId = row.tracking.projectId;
      let bucket = byProject.get(projectId);
      if (bucket == null) {
        bucket = {
          projectName: row.tracking.project.name,
          workDurationMs: 0,
          pauseDurationMs: 0,
          segments: [],
        };
        byProject.set(projectId, bucket);
      }

      bucket.segments.push({ type: row.type, durationMs });
      if (row.type === "work") {
        workDurationMs += durationMs;
        bucket.workDurationMs += durationMs;
      } else {
        pauseDurationMs += durationMs;
        bucket.pauseDurationMs += durationMs;
      }
    }

    const projects: DayStatisticsProject[] = [...byProject.entries()]
      .map(([id, v]) => ({
        projectId: asProjectId(id),
        projectName: v.projectName,
        workDurationMs: v.workDurationMs,
        pauseDurationMs: v.pauseDurationMs,
        segments: v.segments,
      }))
      .sort((a, b) => a.projectName.localeCompare(b.projectName));

    return { workDurationMs, pauseDurationMs, projects };
  }

  private aggregateSummary(rows: IntervalAggRow[]): SummaryStatistics {
    let workDurationMs = 0;
    let pauseDurationMs = 0;
    const byProject = new Map<
      string,
      { projectName: string; workDurationMs: number }
    >();

    for (const row of rows) {
      const endedAt = row.endedAt;
      if (endedAt == null) continue;
      const durationMs = Math.max(
        0,
        endedAt.getTime() - row.startedAt.getTime(),
      );
      if (row.type === "work") {
        workDurationMs += durationMs;
        const projectId = row.tracking.projectId;
        const prev = byProject.get(projectId);
        if (prev == null) {
          byProject.set(projectId, {
            projectName: row.tracking.project.name,
            workDurationMs: durationMs,
          });
        } else {
          prev.workDurationMs += durationMs;
        }
      } else {
        pauseDurationMs += durationMs;
      }
    }

    const projects: SummaryStatisticsProject[] = [...byProject.entries()]
      .map(([id, v]) => ({
        projectId: asProjectId(id),
        projectName: v.projectName,
        workDurationMs: v.workDurationMs,
      }))
      .sort((a, b) => a.projectName.localeCompare(b.projectName));

    return { workDurationMs, pauseDurationMs, projects };
  }
}
