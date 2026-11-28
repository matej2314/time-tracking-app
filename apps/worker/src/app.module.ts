import { Module } from "@nestjs/common";
import { BossService } from "./boss/boss.service";
import { PrismaModule } from "./prisma/prisma.module";
import { CreateSpreadsheetHandler } from "./sheets/create-spreadsheet.handler";
import { DeleteSpreadsheetHandler } from "./sheets/delete-spreadsheet.handler";
import { MockSheetsAdapter } from "./sheets/mock-sheets.adapter";
import { SHEETS_PORT } from "./sheets/sheets.tokens";
import { SyncRowHandler } from "./sync/sync-row.handler";
import { SyncSweeper } from "./sync/sync-sweeper";

@Module({
  imports: [PrismaModule],
  providers: [
    MockSheetsAdapter,
    { provide: SHEETS_PORT, useExisting: MockSheetsAdapter },
    SyncRowHandler,
    SyncSweeper,
    CreateSpreadsheetHandler,
    DeleteSpreadsheetHandler,
    BossService,
  ],
})
export class AppModule {}
