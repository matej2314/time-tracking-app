import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { SheetsController } from "./sheets.controller";
import { SheetsService } from "./sheets.service";

@Module({
  imports: [AuthModule],
  controllers: [SheetsController],
  providers: [SheetsService],
})
export class SheetsModule {}
