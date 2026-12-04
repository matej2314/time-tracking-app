import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { DayFeedController } from "./day-feed.controller";
import { DayFeedHub } from "./day-feed.hub";

@Module({
  imports: [AuthModule],
  controllers: [DayFeedController],
  providers: [DayFeedHub],
  exports: [DayFeedHub],
})
export class DayFeedModule {}
