import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  asTrackingId,
  type SheetsDeleteRowJobPayload,
  type SheetsPort,
} from "@time-tracking/shared";
import { PrismaClient } from "@time-tracking/db";
import { resolveOwnerSheetsAuth } from "./resolve-owner-refresh-token";
import { SHEETS_PORT } from "./sheets.tokens";

@Injectable()
export class DeleteRowHandler {
  private readonly logger = new Logger(DeleteRowHandler.name);

  constructor(
    private readonly prisma: PrismaClient,
    @Inject(SHEETS_PORT) private readonly sheets: SheetsPort,
  ) {}

  async handle(payload: SheetsDeleteRowJobPayload): Promise<void> {
    this.logger.log(
      `Handling delete-row trackingId=${payload.trackingId} spreadsheetId=${payload.spreadsheetId}`,
    );
    // Tracking może już nie istnieć — auth po userId z Sheet (spreadsheetId).
    const sheet = await this.prisma.sheet.findFirst({
      where: { spreadsheetId: payload.spreadsheetId },
    });
    if (!sheet) {
      this.logger.warn(
        `Sheet for spreadsheetId=${payload.spreadsheetId} missing — drop job`,
      );
      return;
    }
    const auth = await resolveOwnerSheetsAuth(this.prisma, sheet.userId);
    await this.sheets.deleteSessionRow(
      {
        trackingId: asTrackingId(payload.trackingId),
        spreadsheetId: payload.spreadsheetId,
      },
      auth,
    );
    this.logger.log(`Deleted row for tracking ${payload.trackingId}`);
  }
}
