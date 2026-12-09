import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  asEmployerId,
  asProjectId,
  asTrackingIntervalId,
} from "@time-tracking/shared";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthUser } from "../auth/auth-user";
import {
  ListIntervalsQueryDto,
  type IntervalPageSize,
} from "./dto/list-intervals-query.dto";
import {
  IntervalsService,
  type IntervalsListResult,
} from "./intervals.service";

@Controller("intervals")
@UseGuards(AuthGuard)
export class IntervalsController {
  constructor(private readonly intervals: IntervalsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListIntervalsQueryDto,
  ): Promise<IntervalsListResult> {
    const page = query.page ?? 1;
    const pageSize = (query.pageSize ?? 25) as IntervalPageSize;
    return this.intervals.list(user.id, {
      page,
      pageSize,
      ...(query.projectId !== undefined
        ? { projectId: asProjectId(query.projectId) }
        : {}),
      ...(query.employerId !== undefined
        ? { employerId: asEmployerId(query.employerId) }
        : {}),
      ...(query.type !== undefined ? { type: query.type } : {}),
      ...(query.from !== undefined ? { from: new Date(query.from) } : {}),
      ...(query.to !== undefined ? { to: new Date(query.to) } : {}),
    });
  }

  @Delete(":intervalId")
  @HttpCode(204)
  remove(
    @CurrentUser() user: AuthUser,
    @Param("intervalId", ParseUUIDPipe) intervalId: string,
  ): Promise<void> {
    return this.intervals.remove(user.id, asTrackingIntervalId(intervalId));
  }
}
