import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { DayFeedModule } from "../day-feed/day-feed.module";
import { IntervalsController } from "./intervals.controller";
import { IntervalsService } from "./intervals.service";

@Module({
  imports: [AuthModule, DayFeedModule],
  controllers: [IntervalsController],
  providers: [IntervalsService],
})
export class IntervalsModule {}
