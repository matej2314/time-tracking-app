import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { DayFeedModule } from "../day-feed/day-feed.module";
import { TrackingController } from "./tracking.controller";
import { TrackingService } from "./tracking.service";

@Module({
  imports: [AuthModule, DayFeedModule],
  controllers: [TrackingController],
  providers: [TrackingService],
  exports: [TrackingService],
})
export class TrackingModule {}
