import { BadRequestException, Injectable } from "@nestjs/common";
import {
  asProjectId,
  asUserId,
  clipSpan,
  overlapsRange,
  previousWarsawPeriodBounds,
  type AdminStatistics,
  type DayStatistics,
  type DayStatisticsProject,
  type DayStatisticsSegment,
  type StatsPeriodComparison,
  type StatsStatistics,
  type SummaryStatistics,
  type SummaryStatisticsProject,
  type UserId,
} from "@time-tracking/shared";
import { PrismaService } from "../prisma/prisma.service";
import {
  aggregateStats,
  clipRows,
  comparisonFrom,
  matchesContentFilter,
  type StatsAggRow,
  type StatsContentFilter,
} from "./aggregate-stats";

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

    return this.aggregateDay(rows, from, to);
  }

  /** Agregaty wszystkich kont: celowo bez filtra `userId` (wyjątek F-19). */
  async admin(): Promise<AdminStatistics> {
    const [users, intervals, openSessions] = await Promise.all([
      this.prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          login: true,
          createdAt: true,
          _count: { select: { projects: { where: { deletedAt: null } } } },
        },
      }),
      // shortcut: sumowanie w Node po całej historii wszystkich kont; przejść na agregację SQL, gdy odpowiedź zacznie być odczuwalnie wolna.
      this.prisma.trackingInterval.findMany({
        where: { type: "work", endedAt: { not: null } },
        select: {
          startedAt: true,
          endedAt: true,
          tracking: { select: { userId: true } },
        },
      }),
      // Najwyżej jedna na konto (indeks `Tracking_one_active_per_user`).
      this.prisma.tracking.findMany({
        where: { stoppedAt: null },
        select: { userId: true, startedAt: true },
      }),
    ]);

    const workMsByUser = new Map<string, number>();
    const lastWorkEndByUser = new Map<string, Date>();
    for (const { startedAt, endedAt, tracking } of intervals) {
      if (!endedAt) continue;
      workMsByUser.set(
        tracking.userId,
        (workMsByUser.get(tracking.userId) ?? 0) +
          Math.max(0, endedAt.getTime() - startedAt.getTime()),
      );
      const last = lastWorkEndByUser.get(tracking.userId);
      if (!last || endedAt > last) {
        lastWorkEndByUser.set(tracking.userId, endedAt);
      }
    }
    const openStartByUser = new Map<string, Date>(
      openSessions.map((s) => [s.userId, s.startedAt]),
    );

    return {
      users: users.map((user) => ({
        userId: asUserId(user.id),
        email: user.login,
        projectCount: user._count.projects,
        workMs: workMsByUser.get(user.id) ?? 0,
        lastActivityAt: lastWorkEndByUser.get(user.id)?.toISOString() ?? null,
        openSessionStartedAt:
          openStartByUser.get(user.id)?.toISOString() ?? null,
        registeredAt: user.createdAt.toISOString(),
      })),
    };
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

  async stats(
    userId: UserId,
    input: {
      projectId?: string;
      employerId?: string;
      taskId?: string;
      type?: "work" | "pause";
      from?: Date;
      to?: Date;
      noEmployer?: boolean;
      noTask?: boolean;
    } = {},
  ): Promise<StatsStatistics> {
    if (input.noEmployer === true && input.employerId !== undefined) {
      throw new BadRequestException("`noEmployer` conflicts with `employerId`");
    }
    if (input.noTask === true && input.taskId !== undefined) {
      throw new BadRequestException("`noTask` conflicts with `taskId`");
    }
    if (
      input.from !== undefined &&
      input.to !== undefined &&
      input.from.getTime() > input.to.getTime()
    ) {
      throw new BadRequestException("`from` must be <= `to`");
    }

    const [rows, catalogRows] = await Promise.all([
      this.prisma.trackingInterval.findMany({
        where: {
          endedAt: { not: null },
          tracking: { userId, stoppedAt: { not: null } },
        },
        include: {
          task: true,
          tracking: {
            include: {
              project: { include: { employer: true, sheet: true } },
            },
          },
        },
        orderBy: { startedAt: "asc" },
      }),
      this.prisma.project.findMany({
        where: { userId, deletedAt: null },
        include: { employer: true },
      }),
    ]);

    const closed: StatsAggRow[] = [];
    for (const row of rows) {
      if (row.endedAt == null || row.tracking.stoppedAt == null) continue;
      closed.push({
        type: row.type,
        startedAt: row.startedAt,
        endedAt: row.endedAt,
        taskId: row.taskId,
        task: row.task
          ? {
              id: row.task.id,
              taskName: row.task.taskName,
              projectId: row.task.projectId,
            }
          : null,
        tracking: {
          id: row.tracking.id,
          startedAt: row.tracking.startedAt,
          stoppedAt: row.tracking.stoppedAt,
          isSynced: row.tracking.isSynced,
          projectId: row.tracking.projectId,
          project: {
            name: row.tracking.project.name,
            deletedAt: row.tracking.project.deletedAt,
            employerId: row.tracking.project.employerId,
            employer: row.tracking.project.employer
              ? {
                  id: row.tracking.project.employer.id,
                  name: row.tracking.project.employer.name,
                  isSystem: row.tracking.project.employer.isSystem,
                }
              : null,
            hasSheet: row.tracking.project.sheet != null,
          },
        },
      });
    }

    const catalog = catalogRows.map((project) => ({
      id: project.id,
      name: project.name,
      deletedAt: project.deletedAt,
      employerId: project.employerId,
      employer: project.employer
        ? {
            id: project.employer.id,
            name: project.employer.name,
            isSystem: project.employer.isSystem,
          }
        : null,
    }));

    const rangeClosed = closed.filter((row) =>
      overlapsRange(row.startedAt, row.endedAt, input.from, input.to),
    );
    const rangeRows = clipRows(rangeClosed, input.from, input.to);
    const filter: StatsContentFilter = {
      ...(input.projectId !== undefined ? { projectId: input.projectId } : {}),
      ...(input.employerId !== undefined
        ? { employerId: input.employerId }
        : {}),
      ...(input.taskId !== undefined ? { taskId: input.taskId } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.noEmployer === true ? { noEmployer: true } : {}),
      ...(input.noTask === true ? { noTask: true } : {}),
    };
    const filtered = rangeRows.filter((row) =>
      matchesContentFilter(row, filter),
    );

    let comparison: StatsPeriodComparison | null = null;
    if (input.from !== undefined && input.to !== undefined) {
      const prev = previousWarsawPeriodBounds(input.from, input.to);
      const prevClosed = closed.filter((row) =>
        overlapsRange(row.startedAt, row.endedAt, prev.from, prev.to),
      );
      const prevRows = clipRows(prevClosed, prev.from, prev.to).filter((row) =>
        matchesContentFilter(row, filter),
      );
      comparison = comparisonFrom(filtered, prevRows, prev.from, prev.to);
    }

    return aggregateStats({
      rangeRows,
      filteredRows: filtered,
      comparison,
      closedRows: closed,
      catalog,
    });
  }

  private aggregateDay(
    rows: IntervalAggRow[],
    from: Date,
    to: Date,
  ): DayStatistics {
    // `to` to ostatnia milisekunda doby włącznie, więc koniec cięcia to +1 ms.
    const end = new Date(to.getTime() + 1);
    let workDurationMs = 0;
    let pauseDurationMs = 0;
    const byProject = new Map<string, ProjectDayBucket>();

    const closed = rows
      .filter(
        (row): row is IntervalAggRow & { endedAt: Date } => row.endedAt != null,
      )
      .slice()
      .sort((a, b) => a.startedAt.getTime() - b.startedAt.getTime());

    for (const row of closed) {
      const clipped = clipSpan(row.startedAt, row.endedAt, from, end);
      if (clipped == null) continue;
      const durationMs =
        clipped.endedAt.getTime() - clipped.startedAt.getTime();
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
