import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { IntervalsController } from "./intervals.controller";
import { IntervalsService } from "./intervals.service";

@Module({
  imports: [AuthModule],
  controllers: [IntervalsController],
  providers: [IntervalsService],
})
export class IntervalsModule {}
