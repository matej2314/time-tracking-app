import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  asProjectId,
  type SheetsDeleteJobPayload,
  type SheetsPort,
} from "@time-tracking/shared";
import { PrismaClient } from "@time-tracking/db";
import { resolveOwnerSheetsAuth } from "./resolve-owner-refresh-token";
import { SHEETS_PORT } from "./sheets.tokens";

@Injectable()
export class DeleteSpreadsheetHandler {
  private readonly logger = new Logger(DeleteSpreadsheetHandler.name);

  constructor(
    private readonly prisma: PrismaClient,
    @Inject(SHEETS_PORT) private readonly sheets: SheetsPort,
  ) {}

  async handle(payload: SheetsDeleteJobPayload): Promise<void> {
    this.logger.log(
      `Handling delete-spreadsheet sheetId=${payload.sheetId} spreadsheetId=${payload.spreadsheetId}`,
    );
    const auth = await resolveOwnerSheetsAuth(this.prisma, payload.userId);
    await this.sheets.deleteSpreadsheet(
      {
        spreadsheetId: payload.spreadsheetId,
        ...(payload.projectId !== undefined
          ? { projectId: asProjectId(payload.projectId) }
          : {}),
      },
      auth,
    );
    this.logger.log(
      `Delete spreadsheet job done sheetId=${payload.sheetId} spreadsheet=${payload.spreadsheetId}`,
    );
  }
}
