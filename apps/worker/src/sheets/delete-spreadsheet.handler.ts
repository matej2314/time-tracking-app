import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  asProjectId,
  type SheetsDeleteJobPayload,
  type SheetsPort,
} from "@time-tracking/shared";
import { PrismaClient } from "@time-tracking/db";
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
      `Handling delete-spreadsheet projectId=${payload.projectId} spreadsheetId=${payload.spreadsheetId}`,
    );
    await this.sheets.deleteSpreadsheet({
      projectId: asProjectId(payload.projectId),
      spreadsheetId: payload.spreadsheetId,
    });

    const sheet = await this.prisma.sheet.findUnique({
      where: { projectId: payload.projectId },
    });
    if (sheet) {
      await this.prisma.sheet.delete({ where: { id: sheet.id } });
    }

    this.logger.log(
      `Delete sheet job done project=${payload.projectId} spreadsheet=${payload.spreadsheetId}`,
    );
  }
}
