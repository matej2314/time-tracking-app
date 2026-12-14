import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Res,
  UseGuards,
} from "@nestjs/common";
import type { Response } from "express";
import {
  asProjectId,
  asTaskId,
  type TrackingSession,
} from "@time-tracking/shared";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import type { AuthUser } from "../auth/auth-user";
import { ManualTrackingDto } from "./dto/manual-tracking.dto";
import { StartTrackingDto } from "./dto/start-tracking.dto";
import { TrackingService } from "./tracking.service";

@Controller("tracking")
@UseGuards(AuthGuard)
export class TrackingController {
  constructor(private readonly tracking: TrackingService) {}

  @Post("start")
  @HttpCode(201)
  start(
    @CurrentUser() user: AuthUser,
    @Body() body: StartTrackingDto,
  ): Promise<TrackingSession> {
    return this.tracking.start(
      user.id,
      asProjectId(body.projectId),
      body.taskId !== undefined ? asTaskId(body.taskId) : undefined,
    );
  }

  @Post("manual")
  @HttpCode(201)
  manual(
    @CurrentUser() user: AuthUser,
    @Body() body: ManualTrackingDto,
  ): Promise<TrackingSession> {
    return this.tracking.manual(user.id, {
      projectId: asProjectId(body.projectId),
      taskId: body.taskId !== undefined ? asTaskId(body.taskId) : undefined,
      startedAt: new Date(body.startedAt),
      stoppedAt: new Date(body.stoppedAt),
      dayFrom: new Date(body.from),
      dayTo: new Date(body.to),
    });
  }

  @Post("pause")
  pause(@CurrentUser() user: AuthUser): Promise<TrackingSession> {
    return this.tracking.pause(user.id);
  }

  @Post("resume")
  resume(@CurrentUser() user: AuthUser): Promise<TrackingSession> {
    return this.tracking.resume(user.id);
  }

  @Post("stop")
  stop(@CurrentUser() user: AuthUser): Promise<TrackingSession> {
    return this.tracking.stop(user.id);
  }

  @Get("active")
  async active(
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrackingSession | void> {
    const session = await this.tracking.getActive(user.id);
    if (!session) {
      res.status(204);
      return;
    }
    return session;
  }
}
