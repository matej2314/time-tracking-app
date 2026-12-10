import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  asProjectId,
  type SheetsCreateJobPayload,
  type SheetsPort,
} from "@time-tracking/shared";
import { PrismaClient } from "@time-tracking/db";
import { resolveOwnerSheetsAuth } from "./resolve-owner-refresh-token";
import { SHEETS_PORT } from "./sheets.tokens";

@Injectable()
export class CreateSpreadsheetHandler {
  private readonly logger = new Logger(CreateSpreadsheetHandler.name);

  constructor(
    private readonly prisma: PrismaClient,
    @Inject(SHEETS_PORT) private readonly sheets: SheetsPort,
  ) {}

  async handle(payload: SheetsCreateJobPayload): Promise<void> {
    this.logger.log(
      `Handling create-spreadsheet projectId=${payload.projectId}`,
    );
    const project = await this.prisma.project.findFirst({
      where: { id: payload.projectId, deletedAt: null },
      include: { sheet: true },
    });

    if (!project) {
      this.logger.warn(
        `Project ${payload.projectId} missing or deleted — drop create job`,
      );
      return;
    }

    if (project.sheet) {
      this.logger.log(
        `Project ${project.id} already has sheet spreadsheetId=${project.sheet.spreadsheetId} — idempotent skip`,
      );
      return;
    }

    const auth = await resolveOwnerSheetsAuth(this.prisma, project.userId);

    this.logger.log(
      `Calling sheets.createSpreadsheet projectId=${project.id} name=${project.name}`,
    );
    const created = await this.sheets.createSpreadsheet(
      {
        projectId: asProjectId(project.id),
        projectName: project.name,
      },
      auth,
    );

    await this.prisma.sheet.upsert({
      where: { projectId: project.id },
      create: {
        status: "active",
        userId: project.userId,
        projectId: project.id,
        projectName: project.name,
        spreadsheetId: created.spreadsheetId,
        spreadsheetUrl: created.spreadsheetUrl,
      },
      update: {
        status: "active",
        userId: project.userId,
        projectName: project.name,
        spreadsheetId: created.spreadsheetId,
        spreadsheetUrl: created.spreadsheetUrl,
      },
    });

    this.logger.log(
      `Created sheet for project ${project.id}: spreadsheetId=${created.spreadsheetId} url=${created.spreadsheetUrl}`,
    );
  }
}
