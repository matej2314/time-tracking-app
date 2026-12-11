import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import { ApiKeysModule } from "./api-keys/api-keys.module";
import { AuthModule } from "./auth/auth.module";
import { validateApiEnv } from "./config/env.validation";
import { rootEnvFilePaths } from "./config/root-env-paths";
import { EmployersModule } from "./employers/employers.module";
import { HealthModule } from "./health/health.module";
import { IntervalsModule } from "./intervals/intervals.module";
import { SheetsOauthModule } from "./integrations/sheets/sheets-oauth.module";
import { MetricsModule } from "./metrics/metrics.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ProjectsModule } from "./projects/projects.module";
import { QueueModule } from "./queue/queue.module";
import { SheetsModule } from "./sheets/sheets.module";
import { DayFeedModule } from "./day-feed/day-feed.module";
import { ExportModule } from "./export/export.module";
import { StatisticsModule } from "./statistics/statistics.module";
import { TrackingModule } from "./tracking/tracking.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: rootEnvFilePaths(),
      validate: validateApiEnv,
    }),
    ThrottlerModule.forRoot(),
    PrismaModule,
    QueueModule,
    AuthModule,
    ApiKeysModule,
    DayFeedModule,
    TrackingModule,
    ProjectsModule,
    EmployersModule,
    IntervalsModule,
    ExportModule,
    StatisticsModule,
    SheetsModule,
    SheetsOauthModule,
    HealthModule,
    MetricsModule,
  ],
})
export class AppModule {}
