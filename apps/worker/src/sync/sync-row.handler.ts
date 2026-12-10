import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  asProjectId,
  asTrackingId,
  employerPresentationLabel,
  sessionWorkDurationMs,
  type SheetsPort,
  type SheetsSyncJobPayload,
} from "@time-tracking/shared";
import { PrismaClient } from "@time-tracking/db";
import { resolveOwnerSheetsAuth } from "../sheets/resolve-owner-refresh-token";
import { SHEETS_PORT } from "../sheets/sheets.tokens";

@Injectable()
export class SyncRowHandler {
  private readonly logger = new Logger(SyncRowHandler.name);

  constructor(
    private readonly prisma: PrismaClient,
    @Inject(SHEETS_PORT) private readonly sheets: SheetsPort,
  ) {}

  async handle(payload: SheetsSyncJobPayload): Promise<void> {
    this.logger.log(`Handling sync-row trackingId=${payload.trackingId}`);
    const tracking = await this.prisma.tracking.findUnique({
      where: { id: payload.trackingId },
      include: {
        intervals: { include: { task: true } },
        project: { include: { sheet: true, employer: true } },
      },
    });

    if (!tracking) {
      this.logger.warn(`Tracking ${payload.trackingId} missing — drop job`);
      return;
    }

    if (tracking.isSynced) {
      this.logger.log(
        `Tracking ${tracking.id} already synced — idempotent skip`,
      );
      return;
    }

    if (!tracking.stoppedAt) {
      throw new Error(`Tracking ${tracking.id} is not stopped`);
    }

    const sheet = tracking.project.sheet;
    if (!sheet) {
      throw new Error(`Project ${tracking.projectId} has no sheet`);
    }

    const firstWork = [...tracking.intervals]
      .filter((i) => i.type === "work")
      .sort((a, b) => a.startedAt.getTime() - b.startedAt.getTime())[0];
    const taskName = firstWork?.task?.taskName ?? "";

    const auth = await resolveOwnerSheetsAuth(this.prisma, tracking.userId);

    await this.sheets.appendSessionRow(
      {
        trackingId: asTrackingId(tracking.id),
        projectId: asProjectId(tracking.projectId),
        spreadsheetId: sheet.spreadsheetId,
        projectName: tracking.project.name,
        employerName: employerPresentationLabel(tracking.project.employer),
        taskName,
        startedAt: tracking.startedAt.toISOString(),
        stoppedAt: tracking.stoppedAt.toISOString(),
        workDurationMs: sessionWorkDurationMs(
          tracking.intervals.map((i) => ({
            type: i.type,
            startedAt: i.startedAt,
            endedAt: i.endedAt,
          })),
          tracking.stoppedAt,
        ),
      },
      auth,
    );

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.tracking.update({
        where: { id: tracking.id },
        data: { isSynced: true },
      }),
      this.prisma.sheet.update({
        where: { id: sheet.id },
        data: { syncedAt: now },
      }),
    ]);

    this.logger.log(`Synced tracking ${tracking.id}`);
  }
}
