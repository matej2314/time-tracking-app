import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  type SheetsPort,
  type SheetsUpdateSpreadsheetTitleJobPayload,
} from "@time-tracking/shared";
import { PrismaClient } from "@time-tracking/db";
import { resolveOwnerSheetsAuth } from "./resolve-owner-refresh-token";
import { SHEETS_PORT } from "./sheets.tokens";

@Injectable()
export class UpdateSpreadsheetTitleHandler {
  private readonly logger = new Logger(UpdateSpreadsheetTitleHandler.name);

  constructor(
    private readonly prisma: PrismaClient,
    @Inject(SHEETS_PORT) private readonly sheets: SheetsPort,
  ) {}

  async handle(payload: SheetsUpdateSpreadsheetTitleJobPayload): Promise<void> {
    this.logger.log(
      `Handling update-spreadsheet-title projectId=${payload.projectId}`,
    );
    const project = await this.prisma.project.findUnique({
      where: { id: payload.projectId },
    });
    if (!project) {
      this.logger.warn(
        `Project ${payload.projectId} missing — drop update-spreadsheet-title job`,
      );
      return;
    }

    const sheet = await this.prisma.sheet.findFirst({
      where: { projectId: project.id, status: "active" },
    });
    if (!sheet) {
      this.logger.log(
        `Project ${project.id} has no active Sheet — no-op update-spreadsheet-title`,
      );
      return;
    }

    const auth = await resolveOwnerSheetsAuth(this.prisma, project.userId);
    this.logger.log(
      `Calling sheets.updateSpreadsheetTitle projectId=${project.id} spreadsheetId=${sheet.spreadsheetId} title=${project.name}`,
    );
    await this.sheets.updateSpreadsheetTitle(
      {
        spreadsheetId: sheet.spreadsheetId,
        title: project.name,
      },
      auth,
    );
    this.logger.log(
      `Updated spreadsheet title projectId=${project.id} spreadsheetId=${sheet.spreadsheetId}`,
    );
  }
}
