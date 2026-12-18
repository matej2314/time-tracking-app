import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { DayStatisticsQueryDto } from "./dto/day-statistics-query.dto";
import { StatsStatisticsQueryDto } from "./dto/stats-statistics-query.dto";
import { SummaryStatisticsQueryDto } from "./dto/summary-statistics-query.dto";
import { StatisticsService } from "./statistics.service";
import type { AuthUser } from "../auth/auth-user";
import type {
  DayStatistics,
  StatsStatistics,
  SummaryStatistics,
} from "@time-tracking/shared";

@Controller("statistics")
@UseGuards(AuthGuard)
export class StatisticsController {
  constructor(private readonly statistics: StatisticsService) {}

  @Get("day")
  day(
    @CurrentUser() user: AuthUser,
    @Query() query: DayStatisticsQueryDto,
  ): Promise<DayStatistics> {
    return this.statistics.day(
      user.id,
      new Date(query.from),
      new Date(query.to),
    );
  }

  @Get("summary")
  summary(
    @CurrentUser() user: AuthUser,
    @Query() query: SummaryStatisticsQueryDto,
  ): Promise<SummaryStatistics> {
    return this.statistics.summary(user.id, {
      ...(query.projectId !== undefined ? { projectId: query.projectId } : {}),
      ...(query.employerId !== undefined
        ? { employerId: query.employerId }
        : {}),
      ...(query.type !== undefined ? { type: query.type } : {}),
      ...(query.from !== undefined ? { from: new Date(query.from) } : {}),
      ...(query.to !== undefined ? { to: new Date(query.to) } : {}),
    });
  }

  @Get("stats")
  stats(
    @CurrentUser() user: AuthUser,
    @Query() query: StatsStatisticsQueryDto,
  ): Promise<StatsStatistics> {
    return this.statistics.stats(user.id, {
      ...(query.projectId !== undefined ? { projectId: query.projectId } : {}),
      ...(query.employerId !== undefined
        ? { employerId: query.employerId }
        : {}),
      ...(query.taskId !== undefined ? { taskId: query.taskId } : {}),
      ...(query.type !== undefined ? { type: query.type } : {}),
      ...(query.from !== undefined ? { from: new Date(query.from) } : {}),
      ...(query.to !== undefined ? { to: new Date(query.to) } : {}),
      ...(query.noEmployer === "true" ? { noEmployer: true } : {}),
      ...(query.noTask === "true" ? { noTask: true } : {}),
    });
  }
}
