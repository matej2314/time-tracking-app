import { Module } from "@nestjs/common";
import { AuthModule } from "../../auth/auth.module";
import { SheetsOauthController } from "./sheets-oauth.controller";
import { SheetsOauthService } from "./sheets-oauth.service";

@Module({
  imports: [AuthModule],
  controllers: [SheetsOauthController],
  providers: [SheetsOauthService],
})
export class SheetsOauthModule {}
