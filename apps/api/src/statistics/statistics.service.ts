import { BadRequestException, Injectable } from "@nestjs/common";
import {
  asProjectId,
  type DayStatistics,
  type DayStatisticsProject,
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
    });

    return this.aggregateClosed(rows);
  }

  async summary(userId: UserId): Promise<DayStatistics> {
    const rows = await this.prisma.trackingInterval.findMany({
      where: {
        endedAt: { not: null },
        tracking: { userId },
      },
      include: {
        tracking: {
          include: { project: true },
        },
      },
    });

    return this.aggregateClosed(rows);
  }

  private aggregateClosed(rows: IntervalAggRow[]): DayStatistics {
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

    const projects: DayStatisticsProject[] = [...byProject.entries()]
      .map(([id, v]) => ({
        projectId: asProjectId(id),
        projectName: v.projectName,
        workDurationMs: v.workDurationMs,
      }))
      .sort((a, b) => a.projectName.localeCompare(b.projectName));

    return { workDurationMs, pauseDurationMs, projects };
  }
}
