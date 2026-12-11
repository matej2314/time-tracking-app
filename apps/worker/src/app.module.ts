import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { BossService } from "./boss/boss.service";
import { validateWorkerEnv } from "./config/env.validation";
import { rootEnvFilePaths } from "./config/root-env-paths";
import { MetricsModule } from "./metrics/metrics.module";
import { PrismaModule } from "./prisma/prisma.module";
import { CreateSpreadsheetHandler } from "./sheets/create-spreadsheet.handler";
import { DeleteRowHandler } from "./sheets/delete-row.handler";
import { DeleteSpreadsheetHandler } from "./sheets/delete-spreadsheet.handler";
import { createSheetsAdapter } from "./sheets/sheets-adapter.factory";
import { SHEETS_PORT } from "./sheets/sheets.tokens";
import { UpdateRowHandler } from "./sheets/update-row.handler";
import { UpdateSpreadsheetTitleHandler } from "./sheets/update-spreadsheet-title.handler";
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
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        createSheetsAdapter(config.get<string>("SHEETS_ADAPTER")),
    },
    SyncRowHandler,
    SyncSweeper,
    CreateSpreadsheetHandler,
    DeleteSpreadsheetHandler,
    UpdateRowHandler,
    DeleteRowHandler,
    UpdateSpreadsheetTitleHandler,
    BossService,
  ],
})
export class AppModule {}
