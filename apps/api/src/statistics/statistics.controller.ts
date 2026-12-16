import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { DayStatisticsQueryDto } from "./dto/day-statistics-query.dto";
import { StatisticsService } from "./statistics.service";
import type { AuthUser } from "../auth/auth-user";
import type {
  DayStatistics,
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
  summary(@CurrentUser() user: AuthUser): Promise<SummaryStatistics> {
    return this.statistics.summary(user.id);
  }
}
