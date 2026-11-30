import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { BossService } from "./boss/boss.service";
import { validateWorkerEnv } from "./config/env.validation";
import { rootEnvFilePaths } from "./config/root-env-paths";
import { MetricsModule } from "./metrics/metrics.module";
import { PrismaModule } from "./prisma/prisma.module";
import { CreateSpreadsheetHandler } from "./sheets/create-spreadsheet.handler";
import { DeleteSpreadsheetHandler } from "./sheets/delete-spreadsheet.handler";
import { createSheetsAdapter } from "./sheets/sheets-adapter.factory";
import { SHEETS_PORT } from "./sheets/sheets.tokens";
import { SyncRowHandler } from "./sync/sync-row.handler";
import { SyncSweeper } from "./sync/sync-sweeper";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: rootEnvFilePaths(),
      validate: validateWorkerEnv,
    }),
    PrismaModule,
    MetricsModule,
  ],
  providers: [
    {
      provide: SHEETS_PORT,
      useFactory: createSheetsAdapter,
    },
    SyncRowHandler,
    SyncSweeper,
    CreateSpreadsheetHandler,
    DeleteSpreadsheetHandler,
    BossService,
  ],
})
export class AppModule {}

